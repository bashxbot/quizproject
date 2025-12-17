import { GoogleGenAI } from "@google/genai";

const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY || "" });

export interface GeneratedQuiz {
  code: string;
  options: string[];
  correctAnswer: number;
  explanation: string;
}

interface GenerateQuizParams {
  language: string;
  difficulty: number;
  topic?: string;
}

const DIFFICULTY_DESCRIPTIONS: Record<number, string> = {
  1: "Beginner - Basic syntax, variables, simple operations, print statements",
  2: "Easy - Loops, conditionals, basic functions, simple arithmetic",
  3: "Intermediate - Arrays, objects, string methods, scope, type coercion",
  4: "Advanced - Closures, async/await, complex logic, recursion",
  5: "Expert - Edge cases, obscure language behaviors, tricky outputs, hoisting",
};

function buildPrompt(params: GenerateQuizParams): string {
  const { language, difficulty, topic } = params;
  const difficultyDesc = DIFFICULTY_DESCRIPTIONS[difficulty] || DIFFICULTY_DESCRIPTIONS[3];
  
  return `You are a programming quiz generator. Create a "guess the output" coding quiz question.

Language: ${language}
Difficulty: ${difficulty}/5 (${difficultyDesc})
${topic ? `Topic Focus: ${topic}` : ""}

Generate a code snippet and 4 possible output options. The code should run and produce a clear, deterministic output.

Return ONLY valid JSON in this exact format (no markdown, no code blocks, just raw JSON):
{
  "code": "the complete runnable code snippet",
  "options": ["option1", "option2", "option3", "option4"],
  "correctAnswer": 0,
  "explanation": "brief explanation of why this output is correct"
}

Rules:
- Code must be syntactically correct and runnable
- Code should clearly produce output (print/console.log/System.out.println/cout)
- Keep code between 3-12 lines maximum - shorter is better
- IMPORTANT: Each option text MUST be 30 characters or less
- IMPORTANT: The total code should be under 400 characters to fit the display
- Include realistic but incorrect options that test understanding
- The correctAnswer is the 0-based index of the correct option
- Match the difficulty level appropriately
- For difficulty 1-2: focus on predictable, educational examples
- For difficulty 3-4: include subtle gotchas and edge cases
- For difficulty 5: include obscure language behaviors and tricky scenarios
- Always return valid JSON that can be parsed directly`;
}

const safeRateLimiter = {
  lastRequestTime: 0,
  requestCount: 0,
  windowStart: Date.now(),
  
  MIN_INTERVAL_MS: 12000,
  MAX_REQUESTS_PER_MINUTE: 5,
  
  canMakeRequest(): { allowed: boolean; waitTimeMs: number; reason?: string } {
    const now = Date.now();
    
    if (now - this.windowStart >= 60000) {
      this.requestCount = 0;
      this.windowStart = now;
    }
    
    if (this.requestCount >= this.MAX_REQUESTS_PER_MINUTE) {
      const waitTime = 60000 - (now - this.windowStart);
      return { 
        allowed: false, 
        waitTimeMs: waitTime,
        reason: `Rate limit: max ${this.MAX_REQUESTS_PER_MINUTE} requests per minute`
      };
    }
    
    const timeSinceLastRequest = now - this.lastRequestTime;
    if (timeSinceLastRequest < this.MIN_INTERVAL_MS) {
      const waitTime = this.MIN_INTERVAL_MS - timeSinceLastRequest;
      return { 
        allowed: false, 
        waitTimeMs: waitTime,
        reason: `Please wait ${Math.ceil(waitTime / 1000)} seconds between requests`
      };
    }
    
    return { allowed: true, waitTimeMs: 0 };
  },
  
  recordRequest(): void {
    this.lastRequestTime = Date.now();
    this.requestCount++;
    console.log(`API request recorded. Count this minute: ${this.requestCount}/${this.MAX_REQUESTS_PER_MINUTE}`);
  }
};

async function generateSingle(prompt: string): Promise<GeneratedQuiz> {
  const response = await ai.models.generateContent({
    model: "gemini-2.5-flash",
    contents: [{ role: "user", parts: [{ text: prompt }] }],
  });

  const text = response.text;
  if (!text) {
    throw new Error("Empty response from AI");
  }
  
  let jsonStr = text.trim();
  
  if (jsonStr.startsWith("```json")) {
    jsonStr = jsonStr.slice(7);
  }
  if (jsonStr.startsWith("```")) {
    jsonStr = jsonStr.slice(3);
  }
  if (jsonStr.endsWith("```")) {
    jsonStr = jsonStr.slice(0, -3);
  }
  jsonStr = jsonStr.trim();

  let parsed: GeneratedQuiz;
  try {
    parsed = JSON.parse(jsonStr) as GeneratedQuiz;
  } catch (parseErr) {
    throw new Error("Failed to parse AI response as JSON");
  }

  if (!parsed.code || !Array.isArray(parsed.options) || parsed.options.length !== 4) {
    throw new Error("Invalid response format from AI");
  }
  if (typeof parsed.correctAnswer !== "number" || parsed.correctAnswer < 0 || parsed.correctAnswer > 3) {
    throw new Error("Invalid correctAnswer in response");
  }

  return parsed;
}

export function checkRateLimit(): { allowed: boolean; waitTime: number } {
  const result = safeRateLimiter.canMakeRequest();
  return {
    allowed: result.allowed,
    waitTime: result.waitTimeMs
  };
}

export async function generateQuiz(params: GenerateQuizParams): Promise<GeneratedQuiz> {
  if (!process.env.GEMINI_API_KEY) {
    throw new Error("GEMINI_API_KEY is not configured");
  }

  const rateCheck = safeRateLimiter.canMakeRequest();
  if (!rateCheck.allowed) {
    const waitSeconds = Math.ceil(rateCheck.waitTimeMs / 1000);
    throw new Error(rateCheck.reason || `Please wait ${waitSeconds} seconds before trying again.`);
  }

  safeRateLimiter.recordRequest();

  const prompt = buildPrompt(params);
  
  try {
    return await generateSingle(prompt);
  } catch (error: any) {
    const statusCode = error?.status || error?.statusCode;
    const errorMessage = error?.message || String(error);
    
    console.error("Gemini API error:", statusCode, errorMessage);
    
    if (statusCode === 429 || errorMessage.includes('RESOURCE_EXHAUSTED') || 
        errorMessage.includes('quota') || errorMessage.includes('exceeded')) {
      throw new Error("API quota exceeded. Please try again later or check your API key limits.");
    }
    
    if (statusCode === 503 || errorMessage.includes('overloaded') || errorMessage.includes('unavailable')) {
      throw new Error("AI service temporarily unavailable. Please try again in a moment.");
    }
    
    throw error;
  }
}

export async function generateMultipleQuizzes(
  params: GenerateQuizParams,
  count: number
): Promise<GeneratedQuiz[]> {
  if (count > 5) {
    throw new Error("Maximum 5 quizzes can be generated at once");
  }
  
  const quizzes: GeneratedQuiz[] = [];
  
  for (let i = 0; i < count; i++) {
    const quiz = await generateQuiz(params);
    quizzes.push(quiz);
    
    if (i < count - 1) {
      await new Promise(resolve => setTimeout(resolve, 5000));
    }
  }
  
  return quizzes;
}

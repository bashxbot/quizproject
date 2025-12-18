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

CRITICAL CHARACTER LIMITS - DO NOT EXCEED:
- MAXIMUM 25 characters per option (each of the 4 options must be 25 chars or less)
- MAXIMUM 250 characters for entire code snippet
- MAXIMUM 3-5 lines of code (very compact)
- Option text must fit in a single line without wrapping

Rules:
- Code must be syntactically correct and runnable
- Code should clearly produce output (print/console.log/System.out.println/cout)
- Keep code EXTREMELY compact and concise
- Write options as short output values, not explanations
- Include realistic but incorrect options that test understanding
- The correctAnswer is the 0-based index of the correct option
- Match the difficulty level appropriately
- For difficulty 1-2: focus on predictable, educational examples
- For difficulty 3-4: include subtle gotchas and edge cases
- For difficulty 5: include obscure language behaviors and tricky scenarios
- Always return valid JSON that can be parsed directly
- VERIFY before returning: count characters in code and each option to ensure limits`;
}

const safeRateLimiter = {
  lastRequestTime: 0,
  requestCount: 0,
  windowStart: Date.now(),
  consecutiveErrors: 0,
  lastErrorTime: 0,
  
  MIN_INTERVAL_MS: 30000,
  MAX_REQUESTS_PER_MINUTE: 2,
  MAX_CONSECUTIVE_ERRORS: 3,
  ERROR_BACKOFF_MS: 120000,
  
  canMakeRequest(): { allowed: boolean; waitTimeMs: number; reason?: string } {
    const now = Date.now();
    
    if (this.consecutiveErrors >= this.MAX_CONSECUTIVE_ERRORS) {
      const timeSinceLastError = now - this.lastErrorTime;
      if (timeSinceLastError < this.ERROR_BACKOFF_MS) {
        const waitTime = this.ERROR_BACKOFF_MS - timeSinceLastError;
        return { 
          allowed: false, 
          waitTimeMs: waitTime,
          reason: `Too many errors. Please wait ${Math.ceil(waitTime / 1000)} seconds before retrying.`
        };
      }
      this.consecutiveErrors = 0;
    }
    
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
    this.consecutiveErrors = 0;
    console.log(`API request recorded. Count this minute: ${this.requestCount}/${this.MAX_REQUESTS_PER_MINUTE}`);
  },
  
  recordError(): void {
    this.consecutiveErrors++;
    this.lastErrorTime = Date.now();
    console.log(`API error recorded. Consecutive errors: ${this.consecutiveErrors}/${this.MAX_CONSECUTIVE_ERRORS}`);
  }
};

async function generateSingle(prompt: string, retries: number = 0): Promise<GeneratedQuiz> {
  try {
    const response = await ai.models.generateContent({
      model: "models/gemini-2.5-flash",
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

    const MAX_CODE_LENGTH = 250;
    const MAX_OPTION_LENGTH = 25;

    if (parsed.code.length > MAX_CODE_LENGTH) {
      throw new Error(`Code too long: ${parsed.code.length} chars (max ${MAX_CODE_LENGTH})`);
    }

    for (let i = 0; i < parsed.options.length; i++) {
      if (parsed.options[i].length > MAX_OPTION_LENGTH) {
        throw new Error(`Option ${i} too long: ${parsed.options[i].length} chars (max ${MAX_OPTION_LENGTH})`);
      }
    }

    if (!parsed.explanation || parsed.explanation.length === 0) {
      throw new Error("Missing explanation");
    }

    return parsed;
  } catch (error: any) {
    const errorMessage = error?.message || String(error);
    const isQuotaError = errorMessage.includes('RESOURCE_EXHAUSTED') || 
                         errorMessage.includes('quota') || 
                         errorMessage.includes('exceeded') ||
                         error?.status === 429;
    
    if (isQuotaError) {
      safeRateLimiter.recordError();
      throw new Error("API quota exceeded. Please try again later.");
    }
    
    if (retries < 2 && !isQuotaError) {
      const backoffMs = Math.pow(2, retries) * 2000;
      console.log(`Retrying after ${backoffMs}ms (attempt ${retries + 1})`);
      await new Promise(resolve => setTimeout(resolve, backoffMs));
      return generateSingle(prompt, retries + 1);
    }
    
    throw error;
  }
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
    safeRateLimiter.recordError();
    const errorMessage = error?.message || String(error);
    
    console.error("Gemini API error:", errorMessage);
    
    if (errorMessage.includes('quota') || errorMessage.includes('RESOURCE_EXHAUSTED')) {
      throw new Error("API quota exceeded. Please try again later.");
    }
    
    if (errorMessage.includes('unavailable') || errorMessage.includes('overloaded')) {
      throw new Error("AI service temporarily unavailable. Please try again soon.");
    }
    
    throw error;
  }
}

export async function generateMultipleQuizzes(
  params: GenerateQuizParams,
  count: number
): Promise<GeneratedQuiz[]> {
  if (count > 2) {
    throw new Error("Maximum 2 quizzes can be generated at once to protect API quota");
  }
  
  const quizzes: GeneratedQuiz[] = [];
  
  for (let i = 0; i < count; i++) {
    const quiz = await generateQuiz(params);
    quizzes.push(quiz);
    
    if (i < count - 1) {
      await new Promise(resolve => setTimeout(resolve, 30000));
    }
  }
  
  return quizzes;
}

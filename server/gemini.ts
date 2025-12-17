import { GoogleGenAI } from "@google/genai";

// Blueprint: javascript_gemini - Gemini AI integration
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

async function sleep(ms: number): Promise<void> {
  return new Promise(resolve => setTimeout(resolve, ms));
}

async function generateWithRetry(prompt: string, maxRetries = 3): Promise<GeneratedQuiz> {
  let lastError: Error | null = null;
  
  for (let attempt = 1; attempt <= maxRetries; attempt++) {
    try {
      const response = await ai.models.generateContent({
        model: "gemini-2.0-flash",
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
    } catch (error: any) {
      const statusCode = error?.status || error?.statusCode;
      const errorMessage = error?.message || String(error);
      
      console.error(`Attempt ${attempt}/${maxRetries} failed:`, errorMessage);
      
      // Check for quota exhaustion - don't retry if quota is exhausted
      const isQuotaError = statusCode === 429 || 
        errorMessage.includes('RESOURCE_EXHAUSTED') ||
        errorMessage.includes('quota') ||
        errorMessage.includes('exceeded');
      
      if (isQuotaError) {
        throw new Error("API quota exceeded. Please check your Gemini API key billing and quota limits, or try again later.");
      }
      
      lastError = error instanceof Error ? error : new Error(String(error));
      
      const isServiceError = statusCode === 503 || 
        errorMessage.includes('503') || errorMessage.includes('overloaded') ||
        errorMessage.includes('unavailable');
      
      if (attempt < maxRetries) {
        const baseDelay = isServiceError ? 2000 : 500;
        const delay = Math.pow(2, attempt) * baseDelay;
        console.log(`Waiting ${delay}ms before retry...`);
        await sleep(delay);
      }
    }
  }
  
  throw lastError || new Error("Failed to generate quiz after retries");
}

const rateLimiter = {
  tokens: 10,
  maxTokens: 10,
  lastRefill: Date.now(),
  refillRate: 60000,
  
  canProceed(): boolean {
    this.refill();
    return this.tokens > 0;
  },
  
  consume(): boolean {
    this.refill();
    if (this.tokens > 0) {
      this.tokens--;
      return true;
    }
    return false;
  },
  
  refill(): void {
    const now = Date.now();
    const elapsed = now - this.lastRefill;
    if (elapsed >= this.refillRate) {
      const refills = Math.floor(elapsed / this.refillRate);
      this.tokens = Math.min(this.maxTokens, this.tokens + refills * this.maxTokens);
      this.lastRefill = now;
    }
  },
  
  getWaitTime(): number {
    this.refill();
    if (this.tokens > 0) return 0;
    return this.refillRate - (Date.now() - this.lastRefill);
  }
};

export function checkRateLimit(): { allowed: boolean; waitTime: number } {
  return {
    allowed: rateLimiter.canProceed(),
    waitTime: rateLimiter.getWaitTime()
  };
}

export async function generateQuiz(params: GenerateQuizParams): Promise<GeneratedQuiz> {
  if (!process.env.GEMINI_API_KEY) {
    throw new Error("GEMINI_API_KEY is not configured");
  }

  if (!rateLimiter.consume()) {
    const waitTime = Math.ceil(rateLimiter.getWaitTime() / 1000);
    throw new Error(`Rate limit exceeded. Please wait ${waitTime} seconds.`);
  }

  const prompt = buildPrompt(params);
  return generateWithRetry(prompt);
}

export async function generateMultipleQuizzes(
  params: GenerateQuizParams,
  count: number
): Promise<GeneratedQuiz[]> {
  const quizzes: GeneratedQuiz[] = [];
  
  for (let i = 0; i < count; i++) {
    if (!rateLimiter.consume()) {
      const waitTime = Math.ceil(rateLimiter.getWaitTime() / 1000);
      throw new Error(`Rate limit exceeded after ${i} quizzes. Please wait ${waitTime} seconds.`);
    }
    
    const prompt = buildPrompt(params);
    const quiz = await generateWithRetry(prompt);
    quizzes.push(quiz);
  }
  
  return quizzes;
}

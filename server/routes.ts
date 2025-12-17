import type { Express } from "express";
import { createServer, type Server } from "http";
import { storage } from "./storage";
import { generateQuiz, generateMultipleQuizzes } from "./gemini";
import { z } from "zod";

const generateQuizSchema = z.object({
  language: z.string().min(1),
  difficulty: z.number().int().min(1).max(5),
  topic: z.string().optional(),
  count: z.number().int().min(1).max(20).optional().default(1),
});

export async function registerRoutes(
  httpServer: Server,
  app: Express
): Promise<Server> {
  app.post("/api/generate-quiz", async (req, res) => {
    try {
      const parsed = generateQuizSchema.safeParse(req.body);
      
      if (!parsed.success) {
        return res.status(400).json({ 
          error: "Invalid request", 
          details: parsed.error.errors 
        });
      }

      const { language, difficulty, topic, count } = parsed.data;

      if (count === 1) {
        const quiz = await generateQuiz({ language, difficulty, topic });
        return res.json({ quizzes: [quiz] });
      } else {
        const quizzes = await generateMultipleQuizzes(
          { language, difficulty, topic },
          count
        );
        return res.json({ quizzes });
      }
    } catch (error) {
      console.error("Quiz generation error:", error);
      
      if (error instanceof Error) {
        if (error.message.includes("GEMINI_API_KEY")) {
          return res.status(500).json({ error: "API key not configured" });
        }
        return res.status(500).json({ error: error.message });
      }
      
      return res.status(500).json({ error: "Failed to generate quiz" });
    }
  });

  return httpServer;
}

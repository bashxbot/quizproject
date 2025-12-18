import type { Express } from "express";
import { createServer, type Server } from "http";
import { storage } from "./storage";
import { generateQuiz, generateMultipleQuizzes } from "./gemini";
import { postToInstagram } from "./instagram";
import { z } from "zod";
import { spawn } from "child_process";
import * as fs from "fs";
import * as path from "path";
import * as os from "os";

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
  // Video conversion endpoint - converts image to 5-second MP4
  app.post("/api/convert-video", async (req, res) => {
    try {
      const { imageData } = req.body;
      
      if (!imageData || typeof imageData !== "string") {
        return res.status(400).json({ error: "Missing image data" });
      }

      // Extract base64 data from data URL
      const base64Match = imageData.match(/^data:image\/(\w+);base64,(.+)$/);
      if (!base64Match) {
        return res.status(400).json({ error: "Invalid image data format" });
      }

      const imageBuffer = Buffer.from(base64Match[2], "base64");
      
      // Create temp files
      const tempDir = os.tmpdir();
      const inputPath = path.join(tempDir, `input-${Date.now()}.png`);
      const outputPath = path.join(tempDir, `output-${Date.now()}.mp4`);

      // Write image to temp file
      fs.writeFileSync(inputPath, imageBuffer);

      // Convert image to 5-second MP4 using ffmpeg
      await new Promise<void>((resolve, reject) => {
        const ffmpeg = spawn("ffmpeg", [
          "-y",
          "-loop", "1",
          "-i", inputPath,
          "-c:v", "libx264",
          "-t", "5",
          "-pix_fmt", "yuv420p",
          "-vf", "scale=trunc(iw/2)*2:trunc(ih/2)*2",
          "-preset", "fast",
          "-crf", "23",
          "-movflags", "+faststart",
          outputPath
        ]);

        ffmpeg.on("close", (code) => {
          if (code === 0) {
            resolve();
          } else {
            reject(new Error(`FFmpeg exited with code ${code}`));
          }
        });

        ffmpeg.on("error", reject);
      });

      // Read output video
      const videoBuffer = fs.readFileSync(outputPath);
      
      // Cleanup temp files
      try {
        fs.unlinkSync(inputPath);
        fs.unlinkSync(outputPath);
      } catch (e) {
        // Ignore cleanup errors
      }

      // Send video as base64
      const videoBase64 = videoBuffer.toString("base64");
      res.json({ video: `data:video/mp4;base64,${videoBase64}` });

    } catch (error) {
      console.error("Video conversion error:", error);
      return res.status(500).json({ error: "Failed to convert video" });
    }
  });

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
        if (error.message.includes("quota") || error.message.includes("RESOURCE_EXHAUSTED")) {
          return res.status(429).json({ error: "API quota exceeded. Please try again later or check your API key limits." });
        }
        if (error.message.includes("Rate limit")) {
          return res.status(429).json({ error: error.message });
        }
        return res.status(500).json({ error: error.message });
      }
      
      return res.status(500).json({ error: "Failed to generate quiz" });
    }
  });

  app.post("/api/post-instagram", async (req, res) => {
    try {
      const schema = z.object({
        imageUrl: z.string().url(),
        caption: z.string().min(1),
      });
      
      const parsed = schema.safeParse(req.body);
      if (!parsed.success) {
        return res.status(400).json({ error: "Invalid request" });
      }

      const businessAccountId = process.env.INSTAGRAM_BUSINESS_ACCOUNT_ID;
      if (!businessAccountId) {
        return res.status(503).json({ 
          error: "Instagram posting not configured yet. Please set up your Instagram Business Account ID to enable automatic posting.",
          notConfigured: true
        });
      }

      const { imageUrl, caption } = parsed.data;
      
      let currentProgress = 0;
      const progressCallback = (progress: number) => {
        currentProgress = progress;
        console.log(`Instagram posting progress: ${progress}%`);
      };
      
      const result = await postToInstagram({ imageUrl, caption, businessAccountId }, progressCallback);
      
      return res.json({ success: true, postId: result.postId, progress: result.progress });
    } catch (error) {
      console.error("Instagram posting error:", error);
      
      if (error instanceof Error) {
        return res.status(500).json({ error: error.message });
      }
      
      return res.status(500).json({ error: "Failed to post to Instagram" });
    }
  });

  return httpServer;
}

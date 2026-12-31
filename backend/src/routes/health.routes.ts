
import { Router, Request, Response } from "express";
import { prisma } from "../config/prisma.js";

const router = Router();

router.get("/", async (_req: Request, res: Response) => {
  try {
    await prisma.$queryRaw`SELECT 1`;

    res.status(200).json({
      success: true,
      message: "MeetMind API is running",
      database: "connected",
      timestamp: new Date().toISOString(),
    });
  } catch {
    res.status(503).json({
      success: false,
      message: "API is running, but database connection failed",
      database: "disconnected",
    });
  }
});

export default router;

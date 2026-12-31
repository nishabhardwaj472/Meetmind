
import { Router, Request, Response } from "express";
import { prisma } from "../config/prisma.js";
import { authenticate } from "../middleware/auth.middleware.js";

const router = Router();

// GET /api/users/me
router.get(
  "/me",
  authenticate,
  async (req: Request, res: Response) => {
    try {
      const user = await prisma.user.findUnique({
        where: {
          id: req.userId,
        },
        select: {
          id: true,
          name: true,
          email: true,
          timezone: true,
          createdAt: true,
        },
      });

      if (!user) {
        return res.status(404).json({
          success: false,
          message: "User not found.",
        });
      }

      return res.status(200).json({
        success: true,
        user: {
          ...user,
          role: "Member",
          company: "",
          language: "English",
        },
      });
    } catch (error) {
      console.error("Profile fetch error:", error);

      return res.status(500).json({
        success: false,
        message: "Unable to fetch user profile.",
      });
    }
  }
);

export default router;

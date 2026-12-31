
import { Router } from "express";

import {
  createMeeting,
  getMeetings,
  getMeetingById,
  updateMeeting,
  startMeeting,
  endMeeting
} from "../controllers/meeting.controller.js";

import { authenticate } from "../middleware/auth.middleware.js";

const router = Router();

router.use(authenticate);

// Meeting CRUD
router.post("/", createMeeting);
router.get("/", getMeetings);

// Meeting lifecycle
router.post("/:id/start", startMeeting);
router.post("/:id/end",endMeeting);

// Individual meeting
router.get("/:id", getMeetingById);
router.patch("/:id", updateMeeting);

export default router;

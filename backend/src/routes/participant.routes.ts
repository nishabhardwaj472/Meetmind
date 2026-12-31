
import { Router } from "express";
import {
  addParticipants,
  getParticipants,
  removeParticipant,
  respondToConsent,
} from "../controllers/participant.controller.js";
import { authenticate } from "../middleware/auth.middleware.js";

const router = Router({ mergeParams: true });

router.use(authenticate);

router.get("/", getParticipants);
router.post("/", addParticipants);
router.patch("/:participantId/consent", respondToConsent);
router.delete("/:participantId", removeParticipant);

export default router;

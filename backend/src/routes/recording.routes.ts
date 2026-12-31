
import { Router } from "express";

import {
  uploadRecording,
  getRecording,
  downloadRecording,
  deleteRecording,
  uploadPrivateRecording,
  getPrivateRecording,
  downloadPrivateRecording,
  deletePrivateRecording,
} from "../controllers/recording.controller.js";

import { authenticate } from "../middleware/auth.middleware.js";
import { recordingUpload } from "../middleware/recordingUpload.middleware.js";

const router = Router({ mergeParams: true });

router.use(authenticate);

// SHARED RECORDING
router.post("/", recordingUpload.single("recording"), uploadRecording);
router.get("/", getRecording);
router.get("/download", downloadRecording);
router.delete("/", deleteRecording);

// PRIVATE RECORDING
router.post(
  "/private",
  recordingUpload.single("recording"),
  uploadPrivateRecording
);

router.get("/private", getPrivateRecording);
router.get("/private/download", downloadPrivateRecording);
router.delete("/private", deletePrivateRecording);

export default router;

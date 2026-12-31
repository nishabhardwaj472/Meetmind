
import express from "express";
import cors from "cors";
import helmet from "helmet";
import healthRoutes from "./routes/health.routes.js";
import authRoutes from "./routes/auth.routes.js";
import userRoutes from "./routes/user.routes.js";
import meetingRoutes from "./routes/meeting.routes.js";
import participantRoutes from "./routes/participant.routes.js";
import recordingRoutes from "./routes/recording.routes.js";

const app = express();

app.use(helmet());

app.use(
  cors({
    origin: process.env.FRONTEND_URL || "http://localhost:5173",
    credentials: true,
  })
);

app.use(express.json({ limit: "10mb" }));

app.get("/", (_req, res) => {
  res.json({
    success: true,
    message: "Welcome to MeetMind API",
  });
});


app.use("/api/auth", authRoutes);
app.use("/api/users", userRoutes);
app.use("/api/meetings/:meetingId/participants", participantRoutes);
app.use(
  "/api/meetings/:meetingId/recording",
  recordingRoutes
);
app.use("/api/meetings", meetingRoutes);
app.use("/api/health", healthRoutes);

export default app;

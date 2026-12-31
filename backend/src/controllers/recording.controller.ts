
import { Request, Response } from "express";
import {
  RecordingStatus,
  RecordingChoice,
  MeetingStatus,
  MeetingType,
} from "@prisma/client";
import fs from "fs/promises";
import path from "path";
import { prisma } from "../config/prisma.js";

const uploadDirectory = path.resolve(
  process.cwd(),
  "uploads",
  "recordings"
);

function getMeetingId(req: Request): string {
  const value = req.params.meetingId;
  return Array.isArray(value) ? value[0] : value ?? "";
}

function serializeRecording(recording: any) {
  return {
    id: recording.id,
    fileName: recording.fileName,
    mimeType: recording.mimeType,
    sizeBytes:
      recording.sizeBytes === null
        ? null
        : Number(recording.sizeBytes),
    durationSec: recording.durationSec,
    status: recording.status,
    format: recording.format,
    startedAt: recording.startedAt,
    savedAt: recording.savedAt,
    createdAt: recording.createdAt,
    updatedAt: recording.updatedAt,
    meetingId: recording.meetingId,
  };
}

function getSafeFilePath(storageKey: string) {
  return path.join(uploadDirectory, path.basename(storageKey));
}

async function removeFileIfUnused(storageKey: string) {
  const [sharedReferences, privateReferences] = await Promise.all([
    prisma.recording.count({
      where: { storageKey },
    }),
    prisma.privateRecording.count({
      where: { storageKey },
    }),
  ]);

  if (sharedReferences === 0 && privateReferences === 0) {
    await fs.unlink(getSafeFilePath(storageKey)).catch(() => undefined);
  }
}

async function getMeeting(meetingId: string) {
  return prisma.meeting.findUnique({
    where: { id: meetingId },
    include: {
      participants: {
        select: {
          id: true,
          userId: true,
          email: true,
          recordingChoice: true,
        },
      },
      recording: true,
    },
  });
}

function isMeetingMember(
  meeting: NonNullable<Awaited<ReturnType<typeof getMeeting>>>,
  userId: string,
  email: string
) {
  return (
    meeting.hostId === userId ||
    meeting.participants.some(
      (participant) =>
        participant.userId === userId ||
        participant.email?.toLowerCase() === email.toLowerCase()
    )
  );
}

async function getParticipantForUser(
  meetingId: string,
  userId: string,
  email: string
) {
  return prisma.meetingParticipant.findFirst({
    where: {
      meetingId,
      OR: [
        { userId },
        { email: email.toLowerCase() },
      ],
    },
  });
}

async function getAuthenticatedUser(userId: string) {
  return prisma.user.findUnique({
    where: { id: userId },
    select: {
      id: true,
      email: true,
    },
  });
}

async function removeUploadedFile(filePath: string | null) {
  if (filePath) {
    await fs.unlink(filePath).catch(() => undefined);
  }
}

// UPLOAD SHARED RECORDING
export async function uploadRecording(req: Request, res: Response) {
  let uploadedFilePath: string | null = null;

  try {
    const userId = req.userId;
    const meetingId = getMeetingId(req);

    if (!userId || !meetingId) {
      return res.status(401).json({
        success: false,
        message: "Authentication and meeting ID are required.",
      });
    }

    if (!req.file) {
      return res.status(400).json({
        success: false,
        message: "Please select an audio or video recording.",
      });
    }

    uploadedFilePath = req.file.path;

    const meeting = await prisma.meeting.findFirst({
      where: {
        id: meetingId,
        hostId: userId,
      },
      include: {
        participants: {
          select: {
            recordingChoice: true,
          },
        },
        recording: true,
      },
    });

    if (!meeting) {
      await removeUploadedFile(uploadedFilePath);

      return res.status(404).json({
        success: false,
        message: "Meeting not found.",
      });
    }

    if (meeting.status === MeetingStatus.live) {
      await removeUploadedFile(uploadedFilePath);

      return res.status(409).json({
        success: false,
        message: "End the meeting before uploading a shared recording.",
      });
    }

    if (
      meeting.mode !== MeetingType.upload &&
      meeting.status !== MeetingStatus.completed
    ) {
      await removeUploadedFile(uploadedFilePath);

      return res.status(409).json({
        success: false,
        message: "Recording uploads are allowed for upload meetings or completed meetings.",
      });
    }

    const sharedRecordingAuthorized = meeting.participants.some(
      (participant) =>
        participant.recordingChoice === RecordingChoice.yes_for_all
    );

    if (!sharedRecordingAuthorized) {
      await removeUploadedFile(uploadedFilePath);

      return res.status(403).json({
        success: false,
        message: "A participant must select Yes for all before a shared recording can be saved.",
      });
    }

    const durationSec = Number(req.body.durationSec ?? 0);

    if (!Number.isFinite(durationSec) || durationSec < 0) {
      await removeUploadedFile(uploadedFilePath);

      return res.status(400).json({
        success: false,
        message: "Invalid recording duration.",
      });
    }

    const previousStorageKey = meeting.recording?.storageKey;

    const recording = await prisma.recording.upsert({
      where: { meetingId },
      create: {
        meetingId,
        storageKey: req.file.filename,
        fileName: req.file.originalname,
        mimeType: req.file.mimetype,
        sizeBytes: BigInt(req.file.size),
        durationSec,
        status: RecordingStatus.available,
        format: path.extname(req.file.originalname).replace(".", "").toLowerCase(),
        savedAt: new Date(),
      },
      update: {
        storageKey: req.file.filename,
        fileName: req.file.originalname,
        mimeType: req.file.mimetype,
        sizeBytes: BigInt(req.file.size),
        durationSec,
        status: RecordingStatus.available,
        format: path.extname(req.file.originalname).replace(".", "").toLowerCase(),
        savedAt: new Date(),
      },
    });

    uploadedFilePath = null;

    if (
      previousStorageKey &&
      previousStorageKey !== recording.storageKey
    ) {
      await removeFileIfUnused(previousStorageKey);
    }

    return res.status(201).json({
      success: true,
      message: "Shared recording uploaded successfully.",
      recording: serializeRecording(recording),
    });
  } catch (error) {
    await removeUploadedFile(uploadedFilePath);

    console.error("Upload shared recording error:", error);

    return res.status(500).json({
      success: false,
      message: "Unable to upload shared recording.",
    });
  }
}

// GET SHARED RECORDING DETAILS
export async function getRecording(req: Request, res: Response) {
  try {
    const userId = req.userId;
    const meetingId = getMeetingId(req);

    if (!userId || !meetingId) {
      return res.status(401).json({
        success: false,
        message: "Authentication and meeting ID are required.",
      });
    }

    const user = await getAuthenticatedUser(userId);

    if (!user) {
      return res.status(401).json({
        success: false,
        message: "Authenticated user not found.",
      });
    }

    const meeting = await getMeeting(meetingId);

    if (!meeting || !isMeetingMember(meeting, user.id, user.email)) {
      return res.status(404).json({
        success: false,
        message: "Meeting not found.",
      });
    }

    if (!meeting.recording) {
      return res.status(404).json({
        success: false,
        message: "No shared recording found.",
      });
    }

    return res.status(200).json({
      success: true,
      recording: serializeRecording(meeting.recording),
    });
  } catch (error) {
    console.error("Get shared recording error:", error);

    return res.status(500).json({
      success: false,
      message: "Unable to fetch shared recording.",
    });
  }
}

// DOWNLOAD SHARED RECORDING
export async function downloadRecording(req: Request, res: Response) {
  try {
    const userId = req.userId;
    const meetingId = getMeetingId(req);

    if (!userId || !meetingId) {
      return res.status(401).json({
        success: false,
        message: "Authentication and meeting ID are required.",
      });
    }

    const user = await getAuthenticatedUser(userId);

    if (!user) {
      return res.status(401).json({
        success: false,
        message: "Authenticated user not found.",
      });
    }

    const meeting = await getMeeting(meetingId);

    if (!meeting || !isMeetingMember(meeting, user.id, user.email)) {
      return res.status(404).json({
        success: false,
        message: "Meeting not found.",
      });
    }

    if (!meeting.recording) {
      return res.status(404).json({
        success: false,
        message: "Shared recording not found.",
      });
    }

    const filePath = getSafeFilePath(meeting.recording.storageKey);

    try {
      await fs.access(filePath);
    } catch {
      return res.status(404).json({
        success: false,
        message: "Recording file is missing from storage.",
      });
    }

    return res.download(
      filePath,
      meeting.recording.fileName ?? "recording"
    );
  } catch (error) {
    console.error("Download shared recording error:", error);

    return res.status(500).json({
      success: false,
      message: "Unable to download shared recording.",
    });
  }
}

// DELETE SHARED RECORDING
export async function deleteRecording(req: Request, res: Response) {
  try {
    const userId = req.userId;
    const meetingId = getMeetingId(req);

    if (!userId || !meetingId) {
      return res.status(401).json({
        success: false,
        message: "Authentication and meeting ID are required.",
      });
    }

    const meeting = await prisma.meeting.findFirst({
      where: {
        id: meetingId,
        hostId: userId,
      },
      include: {
        recording: true,
      },
    });

    if (!meeting) {
      return res.status(404).json({
        success: false,
        message: "Meeting not found.",
      });
    }

    if (!meeting.recording) {
      return res.status(404).json({
        success: false,
        message: "Shared recording not found.",
      });
    }

    const storageKey = meeting.recording.storageKey;

    await prisma.recording.delete({
      where: { meetingId },
    });

    await removeFileIfUnused(storageKey);

    return res.status(200).json({
      success: true,
      message: "Shared recording deleted successfully.",
    });
  } catch (error) {
    console.error("Delete shared recording error:", error);

    return res.status(500).json({
      success: false,
      message: "Unable to delete shared recording.",
    });
  }
}

// UPLOAD PRIVATE RECORDING
export async function uploadPrivateRecording(req: Request, res: Response) {
  let uploadedFilePath: string | null = null;

  try {
    const userId = req.userId;
    const meetingId = getMeetingId(req);

    if (!userId || !meetingId) {
      return res.status(401).json({
        success: false,
        message: "Authentication and meeting ID are required.",
      });
    }

    if (!req.file) {
      return res.status(400).json({
        success: false,
        message: "Please select your recording file.",
      });
    }

    uploadedFilePath = req.file.path;

    const user = await getAuthenticatedUser(userId);

    if (!user) {
      await removeUploadedFile(uploadedFilePath);

      return res.status(401).json({
        success: false,
        message: "Authenticated user not found.",
      });
    }

    const participant = await getParticipantForUser(
      meetingId,
      user.id,
      user.email
    );

    if (
      !participant ||
      participant.recordingChoice !== RecordingChoice.yes_for_me
    ) {
      await removeUploadedFile(uploadedFilePath);

      return res.status(403).json({
        success: false,
        message: "You are not authorized to save a private recording for this meeting.",
      });
    }

    const meeting = await prisma.meeting.findUnique({
      where: { id: meetingId },
      select: {
        id: true,
        status: true,
        mode: true,
      },
    });

    if (
      !meeting ||
      (meeting.mode !== MeetingType.upload &&
        meeting.status !== MeetingStatus.completed)
    ) {
      await removeUploadedFile(uploadedFilePath);

      return res.status(409).json({
        success: false,
        message: "Private recording uploads are allowed after the meeting ends.",
      });
    }

    const durationSec = Number(req.body.durationSec ?? 0);

    if (!Number.isFinite(durationSec) || durationSec < 0) {
      await removeUploadedFile(uploadedFilePath);

      return res.status(400).json({
        success: false,
        message: "Invalid recording duration.",
      });
    }

    const previous = await prisma.privateRecording.findUnique({
      where: {
        meetingId_ownerUserId: {
          meetingId,
          ownerUserId: user.id,
        },
      },
    });

    const recording = await prisma.privateRecording.upsert({
      where: {
        meetingId_ownerUserId: {
          meetingId,
          ownerUserId: user.id,
        },
      },
      create: {
        meetingId,
        ownerUserId: user.id,
        storageKey: req.file.filename,
        fileName: req.file.originalname,
        mimeType: req.file.mimetype,
        sizeBytes: BigInt(req.file.size),
        durationSec,
        status: RecordingStatus.available,
        format: path.extname(req.file.originalname).replace(".", "").toLowerCase(),
        savedAt: new Date(),
      },
      update: {
        storageKey: req.file.filename,
        fileName: req.file.originalname,
        mimeType: req.file.mimetype,
        sizeBytes: BigInt(req.file.size),
        durationSec,
        status: RecordingStatus.available,
        format: path.extname(req.file.originalname).replace(".", "").toLowerCase(),
        savedAt: new Date(),
      },
    });

    uploadedFilePath = null;

    if (
      previous?.storageKey &&
      previous.storageKey !== recording.storageKey
    ) {
      await removeFileIfUnused(previous.storageKey);
    }

    return res.status(201).json({
      success: true,
      message: "Your private recording has been saved.",
      recording: serializeRecording(recording),
    });
  } catch (error) {
    await removeUploadedFile(uploadedFilePath);

    console.error("Upload private recording error:", error);

    return res.status(500).json({
      success: false,
      message: "Unable to save your private recording.",
    });
  }
}

// GET MY PRIVATE RECORDING
export async function getPrivateRecording(req: Request, res: Response) {
  try {
    const userId = req.userId;
    const meetingId = getMeetingId(req);

    if (!userId || !meetingId) {
      return res.status(401).json({
        success: false,
        message: "Authentication and meeting ID are required.",
      });
    }

    const recording = await prisma.privateRecording.findUnique({
      where: {
        meetingId_ownerUserId: {
          meetingId,
          ownerUserId: userId,
        },
      },
    });

    if (!recording) {
      return res.status(404).json({
        success: false,
        message: "Your private recording was not found.",
      });
    }

    return res.status(200).json({
      success: true,
      recording: serializeRecording(recording),
    });
  } catch (error) {
    console.error("Get private recording error:", error);

    return res.status(500).json({
      success: false,
      message: "Unable to fetch your private recording.",
    });
  }
}

// DOWNLOAD MY PRIVATE RECORDING
export async function downloadPrivateRecording(req: Request, res: Response) {
  try {
    const userId = req.userId;
    const meetingId = getMeetingId(req);

    if (!userId || !meetingId) {
      return res.status(401).json({
        success: false,
        message: "Authentication and meeting ID are required.",
      });
    }

    const recording = await prisma.privateRecording.findUnique({
      where: {
        meetingId_ownerUserId: {
          meetingId,
          ownerUserId: userId,
        },
      },
    });

    if (!recording) {
      return res.status(404).json({
        success: false,
        message: "Your private recording was not found.",
      });
    }

    const filePath = getSafeFilePath(recording.storageKey);

    try {
      await fs.access(filePath);
    } catch {
      return res.status(404).json({
        success: false,
        message: "Private recording file is missing from storage.",
      });
    }

    return res.download(
      filePath,
      recording.fileName ?? "private-recording"
    );
  } catch (error) {
    console.error("Download private recording error:", error);

    return res.status(500).json({
      success: false,
      message: "Unable to download your private recording.",
    });
  }
}

// DELETE MY PRIVATE RECORDING
export async function deletePrivateRecording(req: Request, res: Response) {
  try {
    const userId = req.userId;
    const meetingId = getMeetingId(req);

    if (!userId || !meetingId) {
      return res.status(401).json({
        success: false,
        message: "Authentication and meeting ID are required.",
      });
    }

    const recording = await prisma.privateRecording.findUnique({
      where: {
        meetingId_ownerUserId: {
          meetingId,
          ownerUserId: userId,
        },
      },
    });

    if (!recording) {
      return res.status(404).json({
        success: false,
        message: "Your private recording was not found.",
      });
    }

    await prisma.privateRecording.delete({
      where: {
        meetingId_ownerUserId: {
          meetingId,
          ownerUserId: userId,
        },
      },
    });

    await removeFileIfUnused(recording.storageKey);

    return res.status(200).json({
      success: true,
      message: "Your private recording has been deleted.",
    });
  } catch (error) {
    console.error("Delete private recording error:", error);

    return res.status(500).json({
      success: false,
      message: "Unable to delete your private recording.",
    });
  }
}

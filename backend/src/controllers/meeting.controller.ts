
import { Request, Response } from "express";
import {
  MeetingType,
  MeetingStatus,
  RecordingStatus,
  ConsentStatus,
  Prisma,
} from "@prisma/client";
import { randomBytes } from "crypto";
import { z } from "zod";
import { prisma } from "../config/prisma.js";
import { getRecordingConsentPlan } from "../services/recordingPolicy.service.js";

const participantSchema = z.object({
  id: z.string().optional(),
  name: z.string().trim().min(1).max(150),
  role: z.string().optional(),
  email: z.string().email().optional().or(z.literal("")),
});

const locationSchema = z.object({
  kind: z.enum(["online", "venue"]),
  venueName: z.string().optional(),
  address: z.string().optional(),
});

const createMeetingSchema = z.object({
  title: z.string().trim().min(2).max(150),
  description: z.string().trim().max(2000).optional(),
  mode: z.nativeEnum(MeetingType).optional(),
  category: z.string().trim().min(1).max(100).optional(),
  date: z.string().optional(),
  locationDetails: locationSchema.optional(),
  autoRecord: z.boolean().optional(),
  participants: z.array(participantSchema).optional(),
  instant: z.boolean().optional(),
  tags: z.array(z.string()).optional(),
  type: z.string().optional(),
  location: z.string().trim().min(1).max(200).optional(),
  timezone: z.string().trim().min(1).max(100).optional(),
  startedAt: z.string().datetime().optional(),
});

const updateMeetingSchema = z
  .object({
    title: z.string().trim().min(2).max(150).optional(),
    description: z.string().trim().max(2000).nullable().optional(),
    category: z.string().trim().min(1).max(100).optional(),
    date: z.string().optional(),
    locationDetails: locationSchema.optional(),
    location: z.string().trim().min(1).max(200).optional(),
    timezone: z.string().trim().min(1).max(100).optional(),
    tags: z.array(z.string()).optional(),
    autoRecord: z.boolean().optional(),
  })
  .strict()
  .refine((data) => Object.keys(data).length > 0, {
    message: "At least one field must be provided.",
  });

function generateRoomCode() {
  return randomBytes(4).toString("hex").toUpperCase();
}

// Remove confidential recording choices before returning participant data.
function serializeMeeting(meeting: any) {
  return {
    ...meeting,

    participants: meeting.participants?.map((participant: any) => {
      const safeParticipant = { ...participant };

      delete safeParticipant.recordingChoice;
      delete safeParticipant.recordingChoiceAt;

      return safeParticipant;
    }),

    recording: meeting.recording
      ? {
          ...meeting.recording,
          sizeBytes:
            meeting.recording.sizeBytes === null
              ? null
              : Number(meeting.recording.sizeBytes),
        }
      : null,
  };
}

function getMeetingId(req: Request): string | null {
  const rawId = req.params.id;
  const id = Array.isArray(rawId) ? rawId[0] : rawId;
  return id || null;
}

// CREATE MEETING
export async function createMeeting(req: Request, res: Response) {
  try {
    const parsed = createMeetingSchema.safeParse(req.body);

    if (!parsed.success) {
      return res.status(400).json({
        success: false,
        message: "Invalid meeting details.",
        errors: parsed.error.flatten(),
      });
    }

    const userId = req.userId;

    if (!userId) {
      return res.status(401).json({
        success: false,
        message: "Authentication required.",
      });
    }

    const data = parsed.data;

    const legacyMode =
      data.type === "live" || data.type === "upload"
        ? data.type
        : undefined;

    const mode = data.mode ?? legacyMode ?? MeetingType.live;

    const category =
      data.category ??
      (data.type && !legacyMode ? data.type : "Product");

    const meetingDate = data.date ? new Date(data.date) : new Date();

    if (Number.isNaN(meetingDate.getTime())) {
      return res.status(400).json({
        success: false,
        message: "Invalid meeting date.",
      });
    }

    const legacyLocation = data.location?.trim();

    const locationKind =
      data.locationDetails?.kind ??
      (legacyLocation && legacyLocation.toLowerCase() !== "online"
        ? "venue"
        : "online");

    const venueName =
      locationKind === "venue"
        ? data.locationDetails?.venueName ?? legacyLocation ?? null
        : null;

    const address =
      locationKind === "venue"
        ? data.locationDetails?.address ?? null
        : null;

    const isInstant = data.instant === true;

    const canStartImmediately =
      isInstant && (!data.participants || data.participants.length === 0);

    const startedAt = canStartImmediately
      ? data.startedAt
        ? new Date(data.startedAt)
        : new Date()
      : null;

    if (startedAt && Number.isNaN(startedAt.getTime())) {
      return res.status(400).json({
        success: false,
        message: "Invalid meeting start date.",
      });
    }

    const roomCode =
      mode === MeetingType.live ? generateRoomCode() : null;

    const meeting = await prisma.meeting.create({
      data: {
        title: data.title,
        description: data.description,
        type: mode,
        mode,
        category,
        date: meetingDate,
        durationSec: 0,
        locationKind,
        venueName,
        address,
        timezone: data.timezone ?? "Asia/Kolkata",
        tags: data.tags ?? [],
        autoRecord: data.autoRecord ?? true,
        consentRequired: true,
        roomCode,
        status: canStartImmediately
          ? MeetingStatus.live
          : MeetingStatus.scheduled,
        startedAt,
        hostId: userId,
        participants: data.participants?.length
          ? {
              create: data.participants.map((participant) => ({
                displayName: participant.name,
                email: participant.email || null,
                consent: ConsentStatus.pending,
              })),
            }
          : undefined,
      },
      include: {
        participants: true,
        recording: true,
        report: true,
        actionItems: true,
      },
    });

    return res.status(201).json({
      success: true,
      message: canStartImmediately
        ? "Meeting created and started successfully."
        : "Meeting created successfully.",
      meeting: serializeMeeting(meeting),
    });
  } catch (error) {
    console.error("Create meeting error:", error);

    return res.status(500).json({
      success: false,
      message: "Unable to create meeting.",
    });
  }
}

// GET ALL MEETINGS
export async function getMeetings(req: Request, res: Response) {
  try {
    const userId = req.userId;

    if (!userId) {
      return res.status(401).json({
        success: false,
        message: "Authentication required.",
      });
    }

    const meetings = await prisma.meeting.findMany({
      where: { hostId: userId },
      include: {
        participants: true,
        recording: true,
        report: true,
        actionItems: true,
      },
      orderBy: { createdAt: "desc" },
    });

    return res.status(200).json({
      success: true,
      count: meetings.length,
      meetings: meetings.map(serializeMeeting),
    });
  } catch (error) {
    console.error("Get meetings error:", error);

    return res.status(500).json({
      success: false,
      message: "Unable to fetch meetings.",
    });
  }
}

// GET ONE MEETING
export async function getMeetingById(req: Request, res: Response) {
  try {
    const userId = req.userId;
    const meetingId = getMeetingId(req);

    if (!userId) {
      return res.status(401).json({
        success: false,
        message: "Authentication required.",
      });
    }

    if (!meetingId) {
      return res.status(400).json({
        success: false,
        message: "Meeting ID is required.",
      });
    }

    const meeting = await prisma.meeting.findFirst({
      where: {
        id: meetingId,
        hostId: userId,
      },
      include: {
        participants: true,
        recording: true,
        report: true,
        actionItems: true,
      },
    });

    if (!meeting) {
      return res.status(404).json({
        success: false,
        message: "Meeting not found.",
      });
    }

    return res.status(200).json({
      success: true,
      meeting: serializeMeeting(meeting),
    });
  } catch (error) {
    console.error("Get meeting by ID error:", error);

    return res.status(500).json({
      success: false,
      message: "Unable to fetch meeting.",
    });
  }
}

// UPDATE MEETING
export async function updateMeeting(req: Request, res: Response) {
  try {
    const userId = req.userId;
    const meetingId = getMeetingId(req);

    if (!userId) {
      return res.status(401).json({
        success: false,
        message: "Authentication required.",
      });
    }

    if (!meetingId) {
      return res.status(400).json({
        success: false,
        message: "Meeting ID is required.",
      });
    }

    const parsed = updateMeetingSchema.safeParse(req.body);

    if (!parsed.success) {
      return res.status(400).json({
        success: false,
        message: "Invalid meeting update.",
        errors: parsed.error.flatten(),
      });
    }

    const existingMeeting = await prisma.meeting.findFirst({
      where: {
        id: meetingId,
        hostId: userId,
      },
    });

    if (!existingMeeting) {
      return res.status(404).json({
        success: false,
        message: "Meeting not found.",
      });
    }

    if (
      existingMeeting.status === MeetingStatus.live ||
      existingMeeting.status === MeetingStatus.processing
    ) {
      return res.status(409).json({
        success: false,
        message: "A live or processing meeting cannot be edited.",
      });
    }

    const data = parsed.data;
    const updateData: Prisma.MeetingUncheckedUpdateInput = {};

    if (data.title !== undefined) {
      updateData.title = data.title;
    }

    if (data.description !== undefined) {
      updateData.description = data.description;
    }

    if (data.category !== undefined) {
      updateData.category = data.category;
    }

    if (data.timezone !== undefined) {
      updateData.timezone = data.timezone;
    }

    if (data.tags !== undefined) {
      updateData.tags = data.tags;
    }

    if (data.autoRecord !== undefined) {
      updateData.autoRecord = data.autoRecord;
    }

    if (data.date !== undefined) {
      const date = new Date(data.date);

      if (Number.isNaN(date.getTime())) {
        return res.status(400).json({
          success: false,
          message: "Invalid meeting date.",
        });
      }

      updateData.date = date;
    }

    if (data.location !== undefined) {
      const isOnline = data.location.toLowerCase() === "online";

      updateData.locationKind = isOnline ? "online" : "venue";
      updateData.venueName = isOnline ? null : data.location;
      updateData.address = null;
    }

    if (data.locationDetails !== undefined) {
      updateData.locationKind = data.locationDetails.kind;

      updateData.venueName =
        data.locationDetails.kind === "venue"
          ? data.locationDetails.venueName ?? null
          : null;

      updateData.address =
        data.locationDetails.kind === "venue"
          ? data.locationDetails.address ?? null
          : null;
    }

    const meeting = await prisma.meeting.update({
      where: { id: meetingId },
      data: updateData,
      include: {
        participants: true,
        recording: true,
        report: true,
        actionItems: true,
      },
    });

    return res.status(200).json({
      success: true,
      message: "Meeting updated successfully.",
      meeting: serializeMeeting(meeting),
    });
  } catch (error) {
    console.error("Update meeting error:", error);

    return res.status(500).json({
      success: false,
      message: "Unable to update meeting.",
    });
  }
}

// START MEETING
// Participants do not need unanimous recording consent to start a meeting.
export async function startMeeting(req: Request, res: Response) {
  try {
    const userId = req.userId;
    const meetingId = getMeetingId(req);

    if (!userId) {
      return res.status(401).json({
        success: false,
        message: "Authentication required.",
      });
    }

    if (!meetingId) {
      return res.status(400).json({
        success: false,
        message: "Meeting ID is required.",
      });
    }

    const meeting = await prisma.meeting.findFirst({
      where: {
        id: meetingId,
        hostId: userId,
      },
    });

    if (!meeting) {
      return res.status(404).json({
        success: false,
        message: "Meeting not found.",
      });
    }

    if (meeting.mode !== MeetingType.live) {
      return res.status(400).json({
        success: false,
        message: "Only live meetings can be started.",
      });
    }

    if (meeting.status !== MeetingStatus.scheduled) {
      return res.status(409).json({
        success: false,
        message: `Meeting cannot be started because its status is ${meeting.status}.`,
      });
    }

    const updatedMeeting = await prisma.meeting.update({
      where: { id: meeting.id },
      data: {
        status: MeetingStatus.live,
        startedAt: new Date(),
      },
      include: {
        participants: true,
        recording: true,
        report: true,
        actionItems: true,
      },
    });

    return res.status(200).json({
      success: true,
      message: "Meeting started successfully.",
      meeting: serializeMeeting(updatedMeeting),
    });
  } catch (error) {
    console.error("Start meeting error:", error);

    return res.status(500).json({
      success: false,
      message: "Unable to start meeting.",
    });
  }
}

// END MEETING
export async function endMeeting(req: Request, res: Response) {
  try {
    const userId = req.userId;
    const meetingId = getMeetingId(req);

    if (!userId) {
      return res.status(401).json({
        success: false,
        message: "Authentication required.",
      });
    }

    if (!meetingId) {
      return res.status(400).json({
        success: false,
        message: "Meeting ID is required.",
      });
    }

    const meeting = await prisma.meeting.findFirst({
      where: {
        id: meetingId,
        hostId: userId,
      },
    });

    if (!meeting) {
      return res.status(404).json({
        success: false,
        message: "Meeting not found.",
      });
    }

    if (meeting.status !== MeetingStatus.live) {
      return res.status(409).json({
        success: false,
        message: "Only live meetings can be ended.",
        currentStatus: meeting.status,
      });
    }

    // Re-evaluate the policy internally before finalizing recordings.
    // This does not expose private owner IDs or individual choices.
    const recordingPlan = await getRecordingConsentPlan(meetingId);

    if (!recordingPlan.shouldRecord) {
      console.info(
        `Meeting ${meetingId} is ending without a recording consent plan.`
      );
    }

    const endedAt = new Date();

    const durationSec = meeting.startedAt
      ? Math.max(
          0,
          Math.floor(
            (endedAt.getTime() - meeting.startedAt.getTime()) / 1000
          )
        )
      : 0;

    const updatedMeeting = await prisma.$transaction(async (tx) => {
      // Finalize the shared recording, if one is active.
      await tx.recording.updateMany({
        where: {
          meetingId,
          status: RecordingStatus.recording,
        },
        data: {
          status: RecordingStatus.processing,
          savedAt: endedAt,
        },
      });

      // Finalize every active private recording for this meeting.
      // The owner relationship remains unchanged.
      await tx.privateRecording.updateMany({
        where: {
          meetingId,
          status: RecordingStatus.recording,
        },
        data: {
          status: RecordingStatus.processing,
          savedAt: endedAt,
        },
      });

      return tx.meeting.update({
        where: { id: meetingId },
        data: {
          status: MeetingStatus.completed,
          endedAt,
          durationSec,
        },
        include: {
          participants: true,
          recording: true,
          report: true,
          actionItems: true,
        },
      });
    });

    return res.status(200).json({
      success: true,
      message:
        "Meeting ended successfully. Any active recordings are being finalized.",
      meeting: serializeMeeting(updatedMeeting),
    });
  } catch (error) {
    console.error("End meeting error:", error);

    return res.status(500).json({
      success: false,
      message: "Unable to end meeting.",
    });
  }
}

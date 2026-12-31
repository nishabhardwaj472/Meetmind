
import { Request, Response } from "express";
import {
  ConsentStatus,
  RecordingChoice,
  RecordingStatus,
} from "@prisma/client";
import { z } from "zod";
import { prisma } from "../config/prisma.js";
import { getRecordingConsentPlan } from "../services/recordingPolicy.service.js";

const addParticipantsSchema = z.object({
  participants: z
    .array(
      z.object({
        displayName: z.string().trim().min(1).max(150),
        email: z.string().trim().email().optional(),
      })
    )
    .min(1)
    .max(50),
});

const recordingChoiceSchema = z.object({
  recordingChoice: z.enum(["yes_for_me", "yes_for_all", "no"]),
});

function getParam(value: string | string[] | undefined): string {
  return Array.isArray(value) ? value[0] : value ?? "";
}

async function getOwnedMeeting(meetingId: string, userId: string) {
  return prisma.meeting.findFirst({
    where: {
      id: meetingId,
      hostId: userId,
    },
    select: {
      id: true,
      status: true,
    },
  });
}

// GET PARTICIPANTS
// Recording choices are deliberately excluded.
export async function getParticipants(req: Request, res: Response) {
  try {
    const meetingId = getParam(req.params.meetingId);

    if (!req.userId) {
      return res.status(401).json({
        success: false,
        message: "Authentication required.",
      });
    }

    const meeting = await getOwnedMeeting(meetingId, req.userId);

    if (!meeting) {
      return res.status(404).json({
        success: false,
        message: "Meeting not found.",
      });
    }

    const participants = await prisma.meetingParticipant.findMany({
      where: { meetingId },
      orderBy: { displayName: "asc" },
      select: {
        id: true,
        displayName: true,
        email: true,
        joinedAt: true,
        leftAt: true,
        meetingId: true,
        userId: true,
      },
    });

    return res.status(200).json({
      success: true,
      count: participants.length,
      participants,
    });
  } catch (error) {
    console.error("Get participants error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to fetch participants.",
    });
  }
}

// ADD PARTICIPANTS
export async function addParticipants(req: Request, res: Response) {
  try {
    const meetingId = getParam(req.params.meetingId);

    if (!req.userId) {
      return res.status(401).json({
        success: false,
        message: "Authentication required.",
      });
    }

    const parsed = addParticipantsSchema.safeParse(req.body);

    if (!parsed.success) {
      return res.status(400).json({
        success: false,
        message: "Invalid participant data.",
        errors: parsed.error.flatten(),
      });
    }

    const meeting = await getOwnedMeeting(meetingId, req.userId);

    if (!meeting) {
      return res.status(404).json({
        success: false,
        message: "Meeting not found.",
      });
    }

    if (meeting.status !== "scheduled") {
      return res.status(409).json({
        success: false,
        message: "Participants can only be added before the meeting starts.",
      });
    }

    const participantsData = parsed.data.participants.map((participant) => ({
      displayName: participant.displayName,
      email: participant.email?.trim().toLowerCase() ?? null,
    }));

    const emails = participantsData
      .map((participant) => participant.email)
      .filter((email): email is string => Boolean(email));

    if (new Set(emails).size !== emails.length) {
      return res.status(400).json({
        success: false,
        message: "Duplicate email addresses in the request.",
      });
    }

    const existing = emails.length
      ? await prisma.meetingParticipant.findMany({
          where: {
            meetingId,
            email: { in: emails },
          },
          select: { email: true },
        })
      : [];

    const existingEmails = new Set(
      existing.map((participant) => participant.email?.toLowerCase())
    );

    if (emails.some((email) => existingEmails.has(email))) {
      return res.status(409).json({
        success: false,
        message: "One or more participants are already added.",
      });
    }

    const createdParticipants = [];

    for (const participant of participantsData) {
      const user = participant.email
        ? await prisma.user.findUnique({
            where: { email: participant.email },
            select: { id: true },
          })
        : null;

      const created = await prisma.meetingParticipant.create({
        data: {
          displayName: participant.displayName,
          email: participant.email,
          meetingId,
          userId: user?.id ?? null,
          consent: ConsentStatus.pending,
        },
        select: {
          id: true,
          displayName: true,
          email: true,
          meetingId: true,
          userId: true,
        },
      });

      createdParticipants.push(created);
    }

    return res.status(201).json({
      success: true,
      message: "Participants added successfully.",
      count: createdParticipants.length,
      participants: createdParticipants,
    });
  } catch (error) {
    console.error("Add participants error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to add participants.",
    });
  }
}

// SAVE RECORDING CHOICE
export async function respondToConsent(req: Request, res: Response) {
  try {
    const meetingId = getParam(req.params.meetingId);
    const participantId = getParam(req.params.participantId);

    if (!req.userId) {
      return res.status(401).json({
        success: false,
        message: "Authentication required.",
      });
    }

    if (!meetingId || !participantId) {
      return res.status(400).json({
        success: false,
        message: "Meeting ID and participant ID are required.",
      });
    }

    const parsed = recordingChoiceSchema.safeParse(req.body);

    if (!parsed.success) {
      return res.status(400).json({
        success: false,
        message: "Choose yes_for_me, yes_for_all, or no.",
        errors: parsed.error.flatten(),
      });
    }

    const user = await prisma.user.findUnique({
      where: { id: req.userId },
      select: {
        id: true,
        email: true,
      },
    });

    if (!user) {
      return res.status(401).json({
        success: false,
        message: "Authenticated user not found.",
      });
    }

    const participant = await prisma.meetingParticipant.findFirst({
      where: {
        id: participantId,
        meetingId,
      },
      include: {
        meeting: {
          select: { status: true },
        },
      },
    });

    if (!participant) {
      return res.status(404).json({
        success: false,
        message: "Participant not found.",
      });
    }

    const isParticipant =
      participant.userId === user.id ||
      participant.email?.toLowerCase() === user.email.toLowerCase();

    if (!isParticipant) {
      return res.status(403).json({
        success: false,
        message: "Only the participant can select their recording choice.",
      });
    }

    if (
      participant.meeting.status !== "scheduled" &&
      participant.meeting.status !== "live"
    ) {
      return res.status(409).json({
        success: false,
        message: "Recording choice cannot be changed after the meeting ends.",
      });
    }

    const choice: RecordingChoice = parsed.data.recordingChoice;

    // Check and save within one transaction.
    // Any active recording locks choices for every participant.
    const saveResult = await prisma.$transaction(async (tx) => {
      const activeSharedRecording = await tx.recording.findFirst({
        where: {
          meetingId,
          status: RecordingStatus.recording,
        },
        select: { id: true },
      });

      const activePrivateRecording = await tx.privateRecording.findFirst({
        where: {
          meetingId,
          status: RecordingStatus.recording,
        },
        select: { id: true },
      });

      if (activeSharedRecording || activePrivateRecording) {
        return { locked: true };
      }

      await tx.meetingParticipant.update({
        where: { id: participant.id },
        data: {
          recordingChoice: choice,
          recordingChoiceAt: new Date(),
          userId: participant.userId ?? user.id,
        },
      });

      return { locked: false };
    });

    if (saveResult.locked) {
      return res.status(409).json({
        success: false,
        message: "Recording has already started. Recording choices are locked.",
      });
    }

    // Recalculate the policy internally.
    // Never return private owner IDs or individual choices to the client.
    await getRecordingConsentPlan(meetingId);

    return res.status(200).json({
      success: true,
      message: "Your recording preference has been saved.",
    });
  } catch (error) {
    console.error("Save recording choice error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to save your recording preference.",
    });
  }
}

// REMOVE PARTICIPANT
export async function removeParticipant(req: Request, res: Response) {
  try {
    const meetingId = getParam(req.params.meetingId);
    const participantId = getParam(req.params.participantId);

    if (!req.userId) {
      return res.status(401).json({
        success: false,
        message: "Authentication required.",
      });
    }

    const meeting = await getOwnedMeeting(meetingId, req.userId);

    if (!meeting) {
      return res.status(404).json({
        success: false,
        message: "Meeting not found.",
      });
    }

    if (meeting.status !== "scheduled") {
      return res.status(409).json({
        success: false,
        message: "Participants can only be removed before the meeting starts.",
      });
    }

    const participant = await prisma.meetingParticipant.findFirst({
      where: {
        id: participantId,
        meetingId,
      },
      select: { id: true },
    });

    if (!participant) {
      return res.status(404).json({
        success: false,
        message: "Participant not found.",
      });
    }

    await prisma.meetingParticipant.delete({
      where: { id: participant.id },
    });

    return res.status(200).json({
      success: true,
      message: "Participant removed successfully.",
    });
  } catch (error) {
    console.error("Remove participant error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to remove participant.",
    });
  }
}

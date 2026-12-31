
import { RecordingChoice } from "@prisma/client";
import { prisma } from "../config/prisma.js";

export interface RecordingConsentPlan {
  shouldRecord: boolean;
  sharedRecording: boolean;
  privateOwnerIds: string[];
}

export async function getRecordingConsentPlan(
  meetingId: string
): Promise<RecordingConsentPlan> {
  const participants = await prisma.meetingParticipant.findMany({
    where: {
      meetingId,
    },
    select: {
      userId: true,
      recordingChoice: true,
    },
  });

  const sharedRecording = participants.some(
    (participant) =>
      participant.recordingChoice === RecordingChoice.yes_for_all
  );

  const privateOwnerIds = [
    ...new Set(
      participants
        .filter(
          (participant) =>
            participant.recordingChoice === RecordingChoice.yes_for_me
        )
        .map((participant) => participant.userId)
        .filter((id): id is string => Boolean(id))
    ),
  ];

  return {
    shouldRecord: sharedRecording || privateOwnerIds.length > 0,
    sharedRecording,
    privateOwnerIds,
  };
}

-- CreateEnum
CREATE TYPE "RecordingChoice" AS ENUM ('yes_for_me', 'yes_for_all', 'no');

-- AlterTable
ALTER TABLE "MeetingParticipant" ADD COLUMN     "recordingChoice" "RecordingChoice",
ADD COLUMN     "recordingChoiceAt" TIMESTAMP(3);

-- CreateTable
CREATE TABLE "PrivateRecording" (
    "id" TEXT NOT NULL,
    "storageKey" TEXT NOT NULL,
    "fileName" TEXT,
    "mimeType" TEXT,
    "sizeBytes" BIGINT,
    "durationSec" INTEGER,
    "status" "RecordingStatus" NOT NULL DEFAULT 'scheduled',
    "format" TEXT,
    "startedAt" TIMESTAMP(3),
    "savedAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    "meetingId" TEXT NOT NULL,
    "ownerUserId" TEXT NOT NULL,

    CONSTRAINT "PrivateRecording_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "PrivateRecording_ownerUserId_idx" ON "PrivateRecording"("ownerUserId");

-- CreateIndex
CREATE INDEX "PrivateRecording_meetingId_idx" ON "PrivateRecording"("meetingId");

-- CreateIndex
CREATE UNIQUE INDEX "PrivateRecording_meetingId_ownerUserId_key" ON "PrivateRecording"("meetingId", "ownerUserId");

-- CreateIndex
CREATE INDEX "MeetingParticipant_meetingId_idx" ON "MeetingParticipant"("meetingId");

-- CreateIndex
CREATE INDEX "MeetingParticipant_userId_idx" ON "MeetingParticipant"("userId");

-- AddForeignKey
ALTER TABLE "PrivateRecording" ADD CONSTRAINT "PrivateRecording_meetingId_fkey" FOREIGN KEY ("meetingId") REFERENCES "Meeting"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "PrivateRecording" ADD CONSTRAINT "PrivateRecording_ownerUserId_fkey" FOREIGN KEY ("ownerUserId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

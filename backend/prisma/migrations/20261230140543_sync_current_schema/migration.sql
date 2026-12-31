/*
  Warnings:

  - You are about to drop the column `location` on the `Meeting` table. All the data in the column will be lost.
  - Added the required column `updatedAt` to the `ActionItem` table without a default value. This is not possible if the table is not empty.
  - Added the required column `updatedAt` to the `Recording` table without a default value. This is not possible if the table is not empty.

*/
-- AlterEnum
ALTER TYPE "ConsentStatus" ADD VALUE 'not_required';

-- DropForeignKey
ALTER TABLE "Meeting" DROP CONSTRAINT "Meeting_hostId_fkey";

-- AlterTable
ALTER TABLE "AIReport" ADD COLUMN     "blockers" JSONB,
ADD COLUMN     "confidence" DOUBLE PRECISION,
ADD COLUMN     "discussionTopics" JSONB,
ADD COLUMN     "model" TEXT,
ADD COLUMN     "openQuestions" JSONB,
ADD COLUMN     "risks" JSONB,
ADD COLUMN     "status" TEXT NOT NULL DEFAULT 'not_started';

-- AlterTable
ALTER TABLE "ActionItem" ADD COLUMN     "timestampSec" DOUBLE PRECISION,
ADD COLUMN     "updatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP;

-- AlterTable
ALTER TABLE "Meeting"
ADD COLUMN     "address" TEXT,
ADD COLUMN     "autoRecord" BOOLEAN NOT NULL DEFAULT false,
ADD COLUMN     "category" TEXT NOT NULL DEFAULT 'Product',
ADD COLUMN     "consentRequired" BOOLEAN NOT NULL DEFAULT false,
ADD COLUMN     "date" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
ADD COLUMN     "decisions" JSONB,
ADD COLUMN     "durationSec" INTEGER NOT NULL DEFAULT 0,
ADD COLUMN     "errorMessage" TEXT,
ADD COLUMN     "insights" JSONB,
ADD COLUMN     "keyPoints" JSONB,
ADD COLUMN     "liveChat" JSONB,
ADD COLUMN     "locationKind" TEXT NOT NULL DEFAULT 'online',
ADD COLUMN     "mode" "MeetingType" NOT NULL DEFAULT 'live',
ADD COLUMN     "processingStartedAt" TIMESTAMP(3),
ADD COLUMN     "progress" JSONB,
ADD COLUMN     "sourceFile" JSONB,
ADD COLUMN     "summary" TEXT NOT NULL DEFAULT '',
ADD COLUMN     "tags" TEXT[] DEFAULT ARRAY[]::TEXT[],
ADD COLUMN     "transcript" JSONB,
ADD COLUMN     "venueName" TEXT;

UPDATE "Meeting"
SET
    "locationKind" = CASE
        WHEN LOWER(TRIM("location")) = 'online' THEN 'online'
        ELSE 'venue'
    END,
    "venueName" = CASE
        WHEN LOWER(TRIM("location")) = 'online' THEN NULL
        ELSE "location"
    END,
    "mode" = "type";

ALTER TABLE "Meeting" DROP COLUMN "location";

-- AlterTable
ALTER TABLE "Recording" ADD COLUMN     "consent" JSONB,
ADD COLUMN     "format" TEXT,
ADD COLUMN     "savedAt" TIMESTAMP(3),
ADD COLUMN     "startedAt" TIMESTAMP(3),
ADD COLUMN     "updatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP;

-- AlterTable
ALTER TABLE "User" ADD COLUMN     "accent" TEXT NOT NULL DEFAULT 'violet',
ADD COLUMN     "company" TEXT NOT NULL DEFAULT '',
ADD COLUMN     "defaultView" TEXT NOT NULL DEFAULT 'grid',
ADD COLUMN     "language" TEXT NOT NULL DEFAULT 'English',
ADD COLUMN     "meetingReady" BOOLEAN NOT NULL DEFAULT true,
ADD COLUMN     "mentions" BOOLEAN NOT NULL DEFAULT true,
ADD COLUMN     "productUpdates" BOOLEAN NOT NULL DEFAULT false,
ADD COLUMN     "reduceMotion" BOOLEAN NOT NULL DEFAULT false,
ADD COLUMN     "role" TEXT NOT NULL DEFAULT 'Member',
ADD COLUMN     "taskReminders" BOOLEAN NOT NULL DEFAULT true,
ADD COLUMN     "weeklyDigest" BOOLEAN NOT NULL DEFAULT true;

-- CreateTable
CREATE TABLE "Notification" (
    "id" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "body" TEXT NOT NULL,
    "read" BOOLEAN NOT NULL DEFAULT false,
    "kind" TEXT NOT NULL DEFAULT 'system',
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "userId" TEXT NOT NULL,
    "meetingId" TEXT,

    CONSTRAINT "Notification_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "ChatSession" (
    "id" TEXT NOT NULL,
    "title" TEXT NOT NULL DEFAULT 'New conversation',
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "userId" TEXT NOT NULL,

    CONSTRAINT "ChatSession_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "ChatMessage" (
    "id" TEXT NOT NULL,
    "role" TEXT NOT NULL,
    "content" TEXT,
    "blocks" JSONB,
    "sources" JSONB,
    "followUps" JSONB,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "sessionId" TEXT NOT NULL,

    CONSTRAINT "ChatMessage_pkey" PRIMARY KEY ("id")
);

-- AddForeignKey
ALTER TABLE "Meeting" ADD CONSTRAINT "Meeting_hostId_fkey" FOREIGN KEY ("hostId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Notification" ADD CONSTRAINT "Notification_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ChatSession" ADD CONSTRAINT "ChatSession_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ChatMessage" ADD CONSTRAINT "ChatMessage_sessionId_fkey" FOREIGN KEY ("sessionId") REFERENCES "ChatSession"("id") ON DELETE CASCADE ON UPDATE CASCADE;


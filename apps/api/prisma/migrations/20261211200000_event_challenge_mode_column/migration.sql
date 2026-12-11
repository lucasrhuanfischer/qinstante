-- AlterTable
-- Existing events keep the one-at-a-time draw they were configured with; new events default to the list.
ALTER TABLE "event" ADD COLUMN     "challenge_mode" TEXT NOT NULL DEFAULT 'draw';
ALTER TABLE "event" ALTER COLUMN "challenge_mode" SET DEFAULT 'list';

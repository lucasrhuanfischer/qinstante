-- AlterTable
ALTER TABLE "event" ADD COLUMN "completed_at" TIMESTAMPTZ;

UPDATE "event" SET "completed_at" = "updated_at" WHERE "status" = 'completed' AND "completed_at" IS NULL;

-- AlterTable
ALTER TABLE "event" ADD COLUMN     "challenge_prize" TEXT,
ADD COLUMN     "challenges_enabled" BOOLEAN NOT NULL DEFAULT false;

-- AlterTable
ALTER TABLE "memory" ADD COLUMN     "challenge_id" UUID;

-- CreateTable
CREATE TABLE "challenge" (
    "id" UUID NOT NULL,
    "event_id" UUID NOT NULL,
    "title" TEXT NOT NULL,
    "created_at" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ NOT NULL,
    "deleted_at" TIMESTAMPTZ,

    CONSTRAINT "challenge_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "guest_challenge_queue" (
    "id" UUID NOT NULL,
    "guest_id" UUID NOT NULL,
    "challenge_id" UUID NOT NULL,
    "position" INTEGER NOT NULL,
    "created_at" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ NOT NULL,
    "deleted_at" TIMESTAMPTZ,

    CONSTRAINT "guest_challenge_queue_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "challenge_event_id_idx" ON "challenge"("event_id");

-- CreateIndex
CREATE UNIQUE INDEX "guest_challenge_queue_guest_id_challenge_id_key" ON "guest_challenge_queue"("guest_id", "challenge_id");

-- AddForeignKey
ALTER TABLE "challenge" ADD CONSTRAINT "challenge_event_id_fkey" FOREIGN KEY ("event_id") REFERENCES "event"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "guest_challenge_queue" ADD CONSTRAINT "guest_challenge_queue_guest_id_fkey" FOREIGN KEY ("guest_id") REFERENCES "event_guest"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "guest_challenge_queue" ADD CONSTRAINT "guest_challenge_queue_challenge_id_fkey" FOREIGN KEY ("challenge_id") REFERENCES "challenge"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "memory" ADD CONSTRAINT "memory_challenge_id_fkey" FOREIGN KEY ("challenge_id") REFERENCES "challenge"("id") ON DELETE SET NULL ON UPDATE CASCADE;


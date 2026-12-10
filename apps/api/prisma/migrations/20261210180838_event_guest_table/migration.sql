-- CreateTable
CREATE TABLE "event_guest" (
    "id" UUID NOT NULL,
    "event_id" UUID NOT NULL,
    "name" TEXT NOT NULL,
    "phone" TEXT,
    "consented_at" TIMESTAMPTZ NOT NULL,
    "disqualified_at" TIMESTAMPTZ,
    "reentry_attempts" INTEGER NOT NULL DEFAULT 0,
    "last_reentry_attempt_at" TIMESTAMPTZ,
    "anonymized_at" TIMESTAMPTZ,
    "created_at" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ NOT NULL,
    "deleted_at" TIMESTAMPTZ,

    CONSTRAINT "event_guest_pkey" PRIMARY KEY ("id")
);

-- AlterTable
ALTER TABLE "memory" ADD COLUMN "guest_id" UUID;

-- CreateIndex
CREATE UNIQUE INDEX "event_guest_event_id_phone_key" ON "event_guest"("event_id", "phone");

-- AddForeignKey
ALTER TABLE "event_guest" ADD CONSTRAINT "event_guest_event_id_fkey" FOREIGN KEY ("event_id") REFERENCES "event"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "memory" ADD CONSTRAINT "memory_guest_id_fkey" FOREIGN KEY ("guest_id") REFERENCES "event_guest"("id") ON DELETE SET NULL ON UPDATE CASCADE;

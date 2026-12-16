-- AlterTable
ALTER TABLE "event" ADD COLUMN     "likes_enabled" BOOLEAN NOT NULL DEFAULT false;

-- AlterTable
ALTER TABLE "memory" ADD COLUMN     "like_count" INTEGER NOT NULL DEFAULT 0;

-- CreateTable
CREATE TABLE "memory_like" (
    "id" UUID NOT NULL,
    "memory_id" UUID NOT NULL,
    "guest_id" UUID NOT NULL,
    "created_at" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ NOT NULL,
    "deleted_at" TIMESTAMPTZ,

    CONSTRAINT "memory_like_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "memory_like_memory_id_guest_id_key" ON "memory_like"("memory_id", "guest_id");

-- AddForeignKey
ALTER TABLE "memory_like" ADD CONSTRAINT "memory_like_memory_id_fkey" FOREIGN KEY ("memory_id") REFERENCES "memory"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "memory_like" ADD CONSTRAINT "memory_like_guest_id_fkey" FOREIGN KEY ("guest_id") REFERENCES "event_guest"("id") ON DELETE CASCADE ON UPDATE CASCADE;


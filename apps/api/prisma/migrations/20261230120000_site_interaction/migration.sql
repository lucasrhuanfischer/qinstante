-- CreateTable
CREATE TABLE "site_interaction" (
    "id" UUID NOT NULL,
    "session_id" UUID NOT NULL,
    "type" TEXT NOT NULL,
    "source" TEXT NOT NULL,
    "created_at" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "site_interaction_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "site_interaction_created_at_idx" ON "site_interaction"("created_at");

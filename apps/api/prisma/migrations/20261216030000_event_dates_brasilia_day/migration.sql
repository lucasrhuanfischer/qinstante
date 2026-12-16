-- Event days are now cut at midnight in Brasília (UTC-3, no daylight saving since 2019).
-- Rows written before this change hold UTC day boundaries, which closed uploads at 21h on the last day.
UPDATE "event"
SET "start_at" = "start_at" + INTERVAL '3 hours'
WHERE "start_at" = date_trunc('day', "start_at");

UPDATE "event"
SET "end_at" = "end_at" + INTERVAL '3 hours'
WHERE "end_at" = date_trunc('day', "end_at") + INTERVAL '1 day' - INTERVAL '1 millisecond';

UPDATE "event"
SET "available_until" = "available_until" + INTERVAL '3 hours'
WHERE "available_until" = date_trunc('day', "available_until") + INTERVAL '1 day' - INTERVAL '1 millisecond';

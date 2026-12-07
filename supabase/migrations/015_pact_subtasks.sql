-- Add sub_tasks JSONB column to pacts table if it does not exist
ALTER TABLE pacts
ADD COLUMN IF NOT EXISTS sub_tasks JSONB DEFAULT '[]'::jsonb;

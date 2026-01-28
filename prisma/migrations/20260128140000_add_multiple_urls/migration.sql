-- AlterTable: Add urls array column and migrate data from url column
ALTER TABLE "Project" ADD COLUMN "urls" TEXT[] DEFAULT ARRAY[]::TEXT[];

-- Migrate existing url data to urls array
UPDATE "Project" SET "urls" = ARRAY["url"] WHERE "url" IS NOT NULL AND "url" != '';

-- Drop the old url column
ALTER TABLE "Project" DROP COLUMN "url";

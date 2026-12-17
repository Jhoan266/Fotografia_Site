CREATE TYPE "JourneyPhase" AS ENUM ('PREPARATION', 'SESSION', 'EDITING');

-- Opt-in: existing drafts and internal project notes remain private.
ALTER TABLE "Project"
  ADD COLUMN "journeyVisible" BOOLEAN NOT NULL DEFAULT false,
  ADD COLUMN "journeyPhase" "JourneyPhase" NOT NULL DEFAULT 'PREPARATION',
  ADD COLUMN "journeyMessage" TEXT NOT NULL DEFAULT '',
  ADD COLUMN "journeyNextStep" TEXT NOT NULL DEFAULT '',
  ADD COLUMN "journeyExpectedDate" TIMESTAMP(3);

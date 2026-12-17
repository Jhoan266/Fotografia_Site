ALTER TABLE "Project" ADD COLUMN "preparationEnabled" BOOLEAN NOT NULL DEFAULT false;
CREATE TABLE "SessionPreparation" (
  "projectId" TEXT NOT NULL PRIMARY KEY REFERENCES "Project"("id") ON DELETE CASCADE ON UPDATE CASCADE,
  "expectations" TEXT NOT NULL,
  "moments" TEXT NOT NULL DEFAULT '',
  "styleNotes" TEXT NOT NULL DEFAULT '',
  "questions" TEXT NOT NULL DEFAULT '',
  "version" INTEGER NOT NULL DEFAULT 1,
  "updatedAt" TIMESTAMP(3) NOT NULL
);
ALTER TABLE "SessionPreparation" ENABLE ROW LEVEL SECURITY;

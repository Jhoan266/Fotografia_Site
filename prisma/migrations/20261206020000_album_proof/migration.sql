CREATE TABLE "AlbumProof" (
  "id" TEXT NOT NULL PRIMARY KEY,
  "projectId" TEXT NOT NULL REFERENCES "Project"("id") ON DELETE CASCADE ON UPDATE CASCADE,
  "version" INTEGER NOT NULL,
  "title" TEXT NOT NULL,
  "pages" JSONB NOT NULL,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "approvedAt" TIMESTAMP(3),
  "approvedById" TEXT,
  UNIQUE ("projectId", "version")
);
CREATE TABLE "AlbumProofComment" (
  "id" TEXT NOT NULL PRIMARY KEY,
  "proofId" TEXT NOT NULL REFERENCES "AlbumProof"("id") ON DELETE CASCADE ON UPDATE CASCADE,
  "page" INTEGER NOT NULL,
  "text" TEXT NOT NULL,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP
);
CREATE INDEX "AlbumProofComment_proofId_createdAt_idx" ON "AlbumProofComment"("proofId", "createdAt");
ALTER TABLE "AlbumProof" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "AlbumProofComment" ENABLE ROW LEVEL SECURITY;

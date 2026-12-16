-- CreateTable
CREATE TABLE "SiteDocument" (
    "id" TEXT NOT NULL,
    "revision" INTEGER NOT NULL DEFAULT 0,
    "draft" JSONB NOT NULL,
    "published" JSONB,
    "publishedAt" TIMESTAMP(3),
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "SiteDocument_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "SiteDocumentVersion" (
    "id" TEXT NOT NULL,
    "documentId" TEXT NOT NULL,
    "content" JSONB NOT NULL,
    "actorId" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "SiteDocumentVersion_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "SiteDocumentVersion_documentId_createdAt_idx" ON "SiteDocumentVersion"("documentId", "createdAt");

-- AddForeignKey
ALTER TABLE "SiteDocumentVersion" ADD CONSTRAINT "SiteDocumentVersion_documentId_fkey" FOREIGN KEY ("documentId") REFERENCES "SiteDocument"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- Application queries use the database owner; external API roles have no policies.
ALTER TABLE "SiteDocument" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "SiteDocumentVersion" ENABLE ROW LEVEL SECURITY;

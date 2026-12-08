-- CreateTable
CREATE TABLE "FeedItem" (
    "id" SERIAL NOT NULL,
    "sourceId" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "author" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL,
    "type" TEXT NOT NULL,
    "status" TEXT NOT NULL,
    "progress" TEXT,
    "image" TEXT,
    "url" TEXT,

    CONSTRAINT "FeedItem_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "FeedItem_sourceId_key" ON "FeedItem"("sourceId");

-- CreateIndex
CREATE INDEX "FeedItem_createdAt_id_idx" ON "FeedItem"("createdAt", "id");

-- CreateIndex
CREATE INDEX "FeedItem_type_createdAt_idx" ON "FeedItem"("type", "createdAt");

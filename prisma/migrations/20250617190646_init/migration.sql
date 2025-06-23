-- CreateTable
CREATE TABLE "FeedItem" (
    "id" SERIAL NOT NULL,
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

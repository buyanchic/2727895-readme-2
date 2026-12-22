ALTER TABLE "Post" ADD COLUMN "originalAuthorId" TEXT;
UPDATE "Post" AS repost SET "originalAuthorId" = original."authorId"
FROM "Post" AS original WHERE repost."originalPostId" = original."id";
CREATE UNIQUE INDEX "Post_authorId_originalPostId_key" ON "Post"("authorId", "originalPostId");

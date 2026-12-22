import { Injectable } from '@nestjs/common';
import type { Post, Comment, Like } from '@project/shared-types';
import type { Post as DbPost, Comment as DbComment } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service';

export abstract class BlogRepository {
  abstract save(post: Post): Promise<Post>;
  abstract find(id: string): Promise<Post | undefined>;
  abstract list(): Promise<Post[]>;
  abstract delete(id: string): Promise<void>;
  abstract getComments(postId: string): Promise<Comment[]>;
  abstract getComment(id: string): Promise<Comment | undefined>;
  abstract saveComment(comment: Comment): Promise<void>;
  abstract deleteComment(id: string): Promise<void>;
  abstract countLikes(postId: string): Promise<number>;
  abstract saveLike(like: Like): Promise<void>;
  abstract deleteLike(postId: string, userId: string): Promise<void>;
}

function toPost(row: DbPost): Post {
  return {
    ...row,
    title: row.title ?? undefined,
    announcement: row.announcement ?? undefined,
    text: row.text ?? undefined,
    quote: row.quote ?? undefined,
    quoteAuthor: row.quoteAuthor ?? undefined,
    url: row.url ?? undefined,
    fileId: row.fileId ?? undefined,
    description: row.description ?? undefined,
    originalPostId: row.originalPostId ?? undefined,
    createdAt: row.createdAt.toISOString(),
    publishedAt: row.publishedAt.toISOString(),
  };
}
function toComment(row: DbComment): Comment {
  return { ...row, createdAt: row.createdAt.toISOString() };
}

@Injectable()
export class PrismaBlogRepository extends BlogRepository {
  constructor(private readonly prisma: PrismaService) {
    super();
  }
  async save(post: Post) {
    const data = {
      ...post,
      createdAt: new Date(post.createdAt),
      publishedAt: new Date(post.publishedAt),
    };
    return toPost(
      await this.prisma.post.upsert({
        where: { id: post.id },
        create: data,
        update: data,
      }),
    );
  }
  async find(id: string) {
    const row = await this.prisma.post.findUnique({ where: { id } });
    return row ? toPost(row) : undefined;
  }
  async list() {
    return (await this.prisma.post.findMany()).map(toPost);
  }
  async delete(id: string) {
    await this.prisma.post.delete({ where: { id } });
  }
  async getComments(postId: string) {
    return (
      await this.prisma.comment.findMany({
        where: { postId },
        orderBy: { createdAt: 'desc' },
      })
    ).map(toComment);
  }
  async getComment(id: string) {
    const row = await this.prisma.comment.findUnique({ where: { id } });
    return row ? toComment(row) : undefined;
  }
  async saveComment(comment: Comment) {
    await this.prisma.comment.create({
      data: { ...comment, createdAt: new Date(comment.createdAt) },
    });
  }
  async deleteComment(id: string) {
    await this.prisma.comment.delete({ where: { id } });
  }
  async countLikes(postId: string) {
    return this.prisma.like.count({ where: { postId } });
  }
  async saveLike(like: Like) {
    await this.prisma.like.upsert({
      where: { postId_userId: like },
      create: like,
      update: {},
    });
  }
  async deleteLike(postId: string, userId: string) {
    await this.prisma.like.deleteMany({ where: { postId, userId } });
  }
}

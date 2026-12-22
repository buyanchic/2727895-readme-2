import { Injectable, ConflictException } from '@nestjs/common';
import type { Post, Comment, Like } from '@project/shared-types';
import type {
  Prisma,
  Post as DbPost,
  Comment as DbComment,
} from '@prisma/client';
import { PostQueryDto } from './blog.dto';
import { PrismaService } from '../prisma/prisma.service';

export abstract class BlogRepository {
  abstract save(post: Post): Promise<Post>;
  abstract find(id: string): Promise<Post | undefined>;
  abstract list(
    query?: PostQueryDto,
  ): Promise<(Post & { likesCount: number; commentsCount: number })[]>;
  abstract countPublished(authorId: string): Promise<number>;
  abstract findRepost(
    authorId: string,
    originalPostId: string,
  ): Promise<Post | undefined>;
  abstract delete(id: string): Promise<void>;
  abstract getComments(postId: string, page?: number): Promise<Comment[]>;
  abstract countComments(postId: string): Promise<number>;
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
    originalAuthorId: row.originalAuthorId ?? undefined,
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
    try {
      return toPost(
        await this.prisma.post.upsert({
          where: { id: post.id },
          create: data,
          update: data,
        }),
      );
    } catch (error) {
      if (
        typeof error === 'object' &&
        error !== null &&
        'code' in error &&
        error.code === 'P2002'
      )
        throw new ConflictException('Репост уже существует');
      throw error;
    }
  }
  async find(id: string) {
    const row = await this.prisma.post.findUnique({ where: { id } });
    return row ? toPost(row) : undefined;
  }
  async list(query: PostQueryDto = {}) {
    const where: Prisma.PostWhereInput = {
      status:
        query.status === 'draft' && query.authorId ? 'draft' : 'published',
      authorId:
        query.authorIds && query.status !== 'draft'
          ? { in: query.authorIds.split(',').filter(Boolean) }
          : query.authorId,
      type: query.type,
      tags: query.tag ? { has: query.tag.toLowerCase() } : undefined,
      OR: query.search?.trim()
        ? query.search
            .trim()
            .split(/\s+/)
            .slice(0, 20)
            .map((word) => ({ title: { contains: word, mode: 'insensitive' } }))
        : undefined,
    };
    const orderBy: Prisma.PostOrderByWithRelationInput[] = [
      ...(query.sort === 'likes'
        ? [{ likes: { _count: 'desc' as const } }]
        : query.sort === 'comments'
          ? [{ comments: { _count: 'desc' as const } }]
          : []),
      { publishedAt: 'desc' },
      { id: 'asc' },
    ];
    const take = query.limit ?? 25;
    const rows = await this.prisma.post.findMany({
      where,
      orderBy,
      take,
      skip: ((query.page ?? 1) - 1) * take,
      include: { _count: { select: { likes: true, comments: true } } },
    });
    return rows.map(({ _count, ...row }) => ({
      ...toPost(row),
      likesCount: _count.likes,
      commentsCount: _count.comments,
    }));
  }
  async countPublished(authorId: string) {
    return this.prisma.post.count({ where: { authorId, status: 'published' } });
  }
  async findRepost(authorId: string, originalPostId: string) {
    const row = await this.prisma.post.findUnique({
      where: { authorId_originalPostId: { authorId, originalPostId } },
    });
    return row ? toPost(row) : undefined;
  }
  async delete(id: string) {
    await this.prisma.post.delete({ where: { id } });
  }
  async countComments(postId: string) {
    return this.prisma.comment.count({ where: { postId } });
  }
  async getComments(postId: string, page = 1) {
    return (
      await this.prisma.comment.findMany({
        where: { postId },
        orderBy: [{ createdAt: 'desc' }, { id: 'asc' }],
        skip: (page - 1) * 50,
        take: 50,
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

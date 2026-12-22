import { BlogService } from './blog.service';
import { BlogRepository } from './blog.repository';
import type { Post, Comment, Like } from '@project/shared-types';
class TestRepository extends BlogRepository {
  posts = new Map<string, Post>();
  comments = new Map<string, Comment>();
  likes = new Map<string, Like>();
  async save(post: Post) {
    this.posts.set(post.id, post);
    return post;
  }
  async find(id: string) {
    return this.posts.get(id);
  }
  async list() {
    return Promise.all(
      [...this.posts.values()].map(async (p) => ({
        ...p,
        likesCount: await this.countLikes(p.id),
        commentsCount: await this.countComments(p.id),
      })),
    );
  }
  async countPublished(authorId: string) {
    return [...this.posts.values()].filter(
      (p) => p.authorId === authorId && p.status === 'published',
    ).length;
  }
  async findRepost(authorId: string, originalPostId: string) {
    return [...this.posts.values()].find(
      (p) => p.authorId === authorId && p.originalPostId === originalPostId,
    );
  }
  async delete(id: string) {
    this.posts.delete(id);
    for (const [key, c] of this.comments)
      if (c.postId === id) this.comments.delete(key);
    for (const [key, l] of this.likes)
      if (l.postId === id) this.likes.delete(key);
  }
  async countComments(postId: string) {
    return (await this.getComments(postId)).length;
  }
  async getComments(postId: string) {
    return [...this.comments.values()].filter((c) => c.postId === postId);
  }
  async getComment(id: string) {
    return this.comments.get(id);
  }
  async saveComment(c: Comment) {
    this.comments.set(c.id, c);
  }
  async deleteComment(id: string) {
    this.comments.delete(id);
  }
  async countLikes(postId: string) {
    return [...this.likes.values()].filter((l) => l.postId === postId).length;
  }
  async saveLike(l: Like) {
    this.likes.set(JSON.stringify([l.postId, l.userId]), l);
  }
  async deleteLike(postId: string, userId: string) {
    this.likes.delete(JSON.stringify([postId, userId]));
  }
}
describe('BlogService', () => {
  it('creates posts, counts unique likes and removes comments with a post', async () => {
    const repo = new TestRepository(),
      service = new BlogService(repo);
    const post = await service.create({
      authorId: 'author',
      type: 'link',
      url: 'https://example.org',
      tags: ['Test', 'test'],
    });
    expect(post.tags).toEqual(['test']);
    const repost = await service.repost(post.id, 'second');
    expect(repost.originalAuthorId).toBe('author');
    await expect(service.repost(post.id, 'second')).rejects.toThrow();
    await expect(service.repost(post.id, 'author')).rejects.toThrow();
    expect(await service.countPublished('author')).toEqual({ count: 1 });
    await service.like(post.id, 'reader');
    await service.like(post.id, 'reader');
    await service.comment(post.id, {
      authorId: 'reader',
      text: 'Good article',
    });
    expect(await service.detail(post.id)).toMatchObject({
      likesCount: 1,
      commentsCount: 1,
    });
    await expect(service.remove(post.id, 'reader')).rejects.toThrow();
    await service.remove(post.id, 'author');
    expect(repo.comments.size).toBe(0);
    expect(repo.likes.size).toBe(0);
  });
});

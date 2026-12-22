import { BlogService } from './blog.service';
import { BlogRepository } from './blog.repository';
describe('BlogService', () => {
  it('creates posts, counts unique likes and removes comments with a post', () => {
    const repo = new BlogRepository(),
      service = new BlogService(repo);
    const post = service.create({
      authorId: 'author',
      type: 'link',
      url: 'https://example.org',
      tags: ['Test', 'test'],
    });
    expect(post.tags).toEqual(['test']);
    service.like(post.id, 'reader');
    service.like(post.id, 'reader');
    service.comment(post.id, { authorId: 'reader', text: 'Good article' });
    expect(service.detail(post.id)).toMatchObject({
      likesCount: 1,
      commentsCount: 1,
    });
    expect(() => service.remove(post.id, 'reader')).toThrow();
    service.remove(post.id, 'author');
    expect(repo.comments.size).toBe(0);
    expect(repo.likes.size).toBe(0);
  });
});

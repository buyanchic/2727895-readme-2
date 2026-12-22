import { Injectable } from '@nestjs/common';
import type { Post, Comment, Like } from '@project/shared-types';
@Injectable()
export class BlogRepository {
  readonly posts = new Map<string, Post>();
  readonly comments = new Map<string, Comment>();
  readonly likes = new Map<string, Like>();
  save(post: Post) {
    this.posts.set(post.id, post);
    return post;
  }
  find(id: string) {
    return this.posts.get(id);
  }
  list() {
    return [...this.posts.values()];
  }
  delete(id: string) {
    this.posts.delete(id);
    for (const [key, comment] of this.comments)
      if (comment.postId === id) this.comments.delete(key);
    for (const [key, like] of this.likes)
      if (like.postId === id) this.likes.delete(key);
  }
}

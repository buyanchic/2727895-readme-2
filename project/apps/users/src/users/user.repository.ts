import { Injectable } from '@nestjs/common';
import { UserEntity } from './user.entity';

@Injectable()
export class UserRepository {
  private readonly users = new Map<string, UserEntity>();
  findById(id: string) {
    return this.users.get(id);
  }
  findByEmail(email: string) {
    return [...this.users.values()].find(
      (user) => user.email === email.trim().toLowerCase(),
    );
  }
  save(user: UserEntity) {
    this.users.set(user.id, user);
    return user;
  }
  private readonly subscriptions = new Map<string, Set<string>>();
  follow(userId: string, authorId: string) {
    const authors = this.subscriptions.get(userId) ?? new Set<string>();
    authors.add(authorId);
    this.subscriptions.set(userId, authors);
  }
  unfollow(userId: string, authorId: string) {
    this.subscriptions.get(userId)?.delete(authorId);
  }
  following(userId: string) {
    return [...(this.subscriptions.get(userId) ?? [])];
  }
  followers(id: string) {
    return [...this.subscriptions.values()].filter((s) => s.has(id)).length;
  }
}

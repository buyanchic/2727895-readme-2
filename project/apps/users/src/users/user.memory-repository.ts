import { Injectable } from '@nestjs/common';
import { UserRepository } from './user.repository';
import { UserEntity } from './user.entity';

@Injectable()
export class MemoryUserRepository extends UserRepository {
  private readonly users = new Map<string, UserEntity>();
  async findById(id: string) {
    return this.users.get(id);
  }
  async findByEmail(email: string) {
    return [...this.users.values()].find(
      (user) => user.email === email.trim().toLowerCase(),
    );
  }
  async save(user: UserEntity) {
    this.users.set(user.id, user);
    return user;
  }
  private readonly subscriptions = new Map<string, Set<string>>();
  async follow(userId: string, authorId: string) {
    const authors = this.subscriptions.get(userId) ?? new Set<string>();
    authors.add(authorId);
    this.subscriptions.set(userId, authors);
  }
  async unfollow(userId: string, authorId: string) {
    this.subscriptions.get(userId)?.delete(authorId);
  }
  async following(userId: string) {
    return [...(this.subscriptions.get(userId) ?? [])];
  }
  async followers(id: string) {
    return [...this.subscriptions.values()].filter((s) => s.has(id)).length;
  }
}

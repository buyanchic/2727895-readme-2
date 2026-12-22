import { UserEntity } from './user.entity';
export abstract class UserRepository {
  abstract findById(id: string): Promise<UserEntity | undefined>;
  abstract findByEmail(email: string): Promise<UserEntity | undefined>;
  abstract save(user: UserEntity): Promise<UserEntity>;
  abstract follow(userId: string, authorId: string): Promise<void>;
  abstract unfollow(userId: string, authorId: string): Promise<void>;
  abstract following(userId: string): Promise<string[]>;
  abstract followers(id: string): Promise<number>;
}

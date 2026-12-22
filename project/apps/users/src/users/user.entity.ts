import { randomUUID } from 'node:crypto';
import * as bcrypt from 'bcrypt';
import type { User, PublicUser } from '@project/shared-types';
import type { RegisterUserDto } from './user.dto';

export class UserEntity implements User {
  id = randomUUID();
  createdAt = new Date().toISOString();
  passwordHash = '';
  email: string;
  name: string;
  avatarId?: string;

  constructor(input: RegisterUserDto) {
    this.email = input.email.trim().toLowerCase();
    this.name = input.name.trim();
    this.avatarId = input.avatarId;
  }
  async setPassword(password: string) {
    this.passwordHash = await bcrypt.hash(password, 10);
  }
  async comparePassword(password: string) {
    return bcrypt.compare(password, this.passwordHash);
  }
  toPublic(): PublicUser {
    return {
      id: this.id,
      email: this.email,
      name: this.name,
      avatarId: this.avatarId,
      createdAt: this.createdAt,
    };
  }
}

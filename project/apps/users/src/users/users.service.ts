import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
  UnauthorizedException,
} from '@nestjs/common';
import { UserEntity } from './user.entity';
import { UserRepository } from './user.repository';
import { ChangePasswordDto, LoginUserDto, RegisterUserDto } from './user.dto';

@Injectable()
export class UsersService {
  constructor(private readonly repository: UserRepository) {}
  private validPassword(password: unknown): password is string {
    return (
      typeof password === 'string' &&
      password.length >= 6 &&
      password.length <= 12
    );
  }
  private async user(id: string) {
    const user = await this.repository.findById(id);
    if (!user) throw new NotFoundException('Пользователь не найден');
    return user;
  }
  async register(dto: RegisterUserDto) {
    if (
      !dto ||
      typeof dto.email !== 'string' ||
      !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(dto.email.trim()) ||
      typeof dto.name !== 'string' ||
      dto.name.trim().length < 3 ||
      dto.name.trim().length > 50 ||
      !this.validPassword(dto.password)
    )
      throw new BadRequestException('Некорректные данные регистрации');
    if (await this.repository.findByEmail(dto.email))
      throw new ConflictException('Email уже зарегистрирован');
    const user = new UserEntity(dto);
    await user.setPassword(dto.password);
    if (await this.repository.findByEmail(dto.email))
      throw new ConflictException('Email уже зарегистрирован');
    return (await this.repository.save(user)).toPublic();
  }
  async login(dto: LoginUserDto) {
    const user =
      typeof dto?.email === 'string'
        ? await this.repository.findByEmail(dto.email)
        : undefined;
    if (
      !user ||
      typeof dto.password !== 'string' ||
      !(await user.comparePassword(dto.password))
    )
      throw new UnauthorizedException('Неверный email или пароль');
    return user.toPublic();
  }
  async detail(id: string) {
    return {
      ...(await this.user(id)).toPublic(),
      followersCount: await this.repository.followers(id),
    };
  }
  async changePassword(id: string, dto: ChangePasswordDto) {
    const user = await this.user(id);
    if (
      typeof dto?.currentPassword !== 'string' ||
      !(await user.comparePassword(dto.currentPassword))
    )
      throw new UnauthorizedException('Неверный пароль');
    if (!this.validPassword(dto.newPassword))
      throw new BadRequestException('Некорректный новый пароль');
    await user.setPassword(dto.newPassword);
    await this.repository.save(user);
  }
  async follow(id: string, authorId: string) {
    await this.user(id);
    await this.user(authorId);
    if (id === authorId)
      throw new BadRequestException('Нельзя подписаться на себя');
    await this.repository.follow(id, authorId);
  }
  async unfollow(id: string, authorId: string) {
    await this.user(id);
    await this.repository.unfollow(id, authorId);
  }
  async following(id: string) {
    await this.user(id);
    return this.repository.following(id);
  }
}

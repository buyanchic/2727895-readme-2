import { ConflictException, Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import { UserEntity } from './user.entity';
import { UserRepository } from './user.repository';
import { UserModel, SubscriptionModel } from './user.model';

@Injectable()
export class MongoUserRepository extends UserRepository {
  constructor(
    @InjectModel(UserModel.name) private readonly users: Model<UserModel>,
    @InjectModel(SubscriptionModel.name)
    private readonly subscriptions: Model<SubscriptionModel>,
  ) {
    super();
  }
  async findById(id: string) {
    const value = await this.users
      .findOne({ id })
      .select('+passwordHash')
      .lean()
      .exec();
    return value ? UserEntity.fromStored(value) : undefined;
  }
  async findByEmail(email: string) {
    const value = await this.users
      .findOne({ email: email.trim().toLowerCase() })
      .select('+passwordHash')
      .lean()
      .exec();
    return value ? UserEntity.fromStored(value) : undefined;
  }
  async save(user: UserEntity) {
    try {
      await this.users
        .updateOne(
          { id: user.id },
          {
            $set: {
              email: user.email,
              name: user.name,
              avatarId: user.avatarId,
              passwordHash: user.passwordHash,
              createdAt: user.createdAt,
            },
          },
          { upsert: true, runValidators: true },
        )
        .exec();
      return user;
    } catch (error) {
      if (
        typeof error === 'object' &&
        error !== null &&
        'code' in error &&
        error.code === 11000
      )
        throw new ConflictException('Email уже зарегистрирован');
      throw error;
    }
  }
  async follow(userId: string, authorId: string) {
    await this.subscriptions
      .updateOne(
        { followerId: userId, authorId },
        { $setOnInsert: { followerId: userId, authorId } },
        { upsert: true },
      )
      .exec();
  }
  async unfollow(userId: string, authorId: string) {
    await this.subscriptions.deleteOne({ followerId: userId, authorId }).exec();
  }
  async following(userId: string) {
    return (
      await this.subscriptions
        .find({ followerId: userId })
        .select('authorId')
        .lean()
        .exec()
    ).map((s) => s.authorId);
  }
  async followers(id: string) {
    return this.subscriptions.countDocuments({ authorId: id }).exec();
  }
}

import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { UsersController } from './users.controller';
import { UsersService } from './users.service';
import { UserRepository } from './user.repository';
import { MongoUserRepository } from './user.mongo-repository';
import {
  UserModel,
  UserSchema,
  SubscriptionModel,
  SubscriptionSchema,
} from './user.model';
@Module({
  imports: [
    MongooseModule.forFeature([
      { name: UserModel.name, schema: UserSchema },
      { name: SubscriptionModel.name, schema: SubscriptionSchema },
    ]),
  ],
  controllers: [UsersController],
  providers: [
    UsersService,
    { provide: UserRepository, useClass: MongoUserRepository },
  ],
  exports: [UsersService],
})
export class UsersModule {}

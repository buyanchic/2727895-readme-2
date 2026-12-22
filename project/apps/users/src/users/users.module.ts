import { NotificationPublisher } from '@project/shared-types';
import { JwtModule } from '@nestjs/jwt';
import { TokenService } from './token.service';
import { AccessGuard } from './access.guard';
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
    JwtModule.register({}),
    MongooseModule.forFeature([
      { name: UserModel.name, schema: UserSchema },
      { name: SubscriptionModel.name, schema: SubscriptionSchema },
    ]),
  ],
  controllers: [UsersController],
  providers: [
    NotificationPublisher,
    UsersService,
    TokenService,
    AccessGuard,
    { provide: UserRepository, useClass: MongoUserRepository },
  ],
  exports: [UsersService],
})
export class UsersModule {}

import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { GatewayService } from '../gateway/gateway.service';
import {
  UsersGatewayController,
  PostsGatewayController,
  FilesGatewayController,
} from '../gateway/gateway.controller';
@Module({
  imports: [
    ConfigModule.forRoot({
      isGlobal: true,
      envFilePath: ['apps/api-gateway/.env', '.env'],
    }),
  ],
  controllers: [
    UsersGatewayController,
    PostsGatewayController,
    FilesGatewayController,
  ],
  providers: [GatewayService],
})
export class AppModule {}

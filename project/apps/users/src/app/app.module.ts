import { UsersModule } from '../users/users.module';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { MongooseModule } from '@nestjs/mongoose';
import { buildMongoUri } from '../config/mongo.config';
import { Module } from '@nestjs/common';
import { AppController } from './app.controller';
import { AppService } from './app.service';

@Module({
  imports: [
    ConfigModule.forRoot({
      isGlobal: true,
      envFilePath: ['apps/users/.env', '.env'],
      validate: (env) => {
        buildMongoUri(env);
        return env;
      },
    }),
    MongooseModule.forRootAsync({
      imports: [ConfigModule],
      inject: [ConfigService],
      useFactory: (config: ConfigService) => ({
        uri: buildMongoUri(
          Object.fromEntries(
            [
              'MONGO_HOST',
              'MONGO_PORT',
              'MONGO_DATABASE',
              'MONGO_USER',
              'MONGO_PASSWORD',
            ].map((key) => [key, config.get<string>(key)]),
          ),
        ),
      }),
    }),
    UsersModule,
  ],
  controllers: [AppController],
  providers: [AppService],
})
export class AppModule {}

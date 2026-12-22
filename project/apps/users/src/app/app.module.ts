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
        for (const key of ['JWT_ACCESS_SECRET', 'JWT_REFRESH_SECRET']) {
          if (typeof env[key] !== 'string' || env[key].length < 32)
            throw new Error(key + ' must contain at least 32 characters');
        }
        if (env.JWT_ACCESS_SECRET === env.JWT_REFRESH_SECRET)
          throw new Error('JWT secrets must differ');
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

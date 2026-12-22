import { Module } from '@nestjs/common';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { MongooseModule } from '@nestjs/mongoose';
import { NotificationController } from '../notifications/notification.controller';
import { NotificationService } from '../notifications/notification.service';
import { MailService } from '../notifications/mail.service';
import {
  Subscriber,
  SubscriberSchema,
  PublishedPost,
  PublishedPostSchema,
  Delivery,
  DeliverySchema,
} from '../notifications/notification.model';
@Module({
  imports: [
    ConfigModule.forRoot({
      isGlobal: true,
      envFilePath: ['apps/notify/.env', '.env'],
      validate: (env) => {
        for (const key of [
          'RABBITMQ_URL',
          'RABBITMQ_QUEUE',
          'NOTIFY_MONGO_URL',
          'SMTP_HOST',
          'SMTP_PORT',
          'SMTP_FROM',
          'NOTIFY_CRON_SECRET',
        ])
          if (!env[key]) throw new Error(key + ' is required');
        if (env.NOTIFY_CRON_SECRET.length < 32)
          throw new Error(
            'NOTIFY_CRON_SECRET must contain at least 32 characters',
          );
        return env;
      },
    }),
    MongooseModule.forRootAsync({
      inject: [ConfigService],
      useFactory: (config: ConfigService) => ({
        uri: config.getOrThrow<string>('NOTIFY_MONGO_URL'),
      }),
    }),
    MongooseModule.forFeature([
      { name: Subscriber.name, schema: SubscriberSchema },
      { name: PublishedPost.name, schema: PublishedPostSchema },
      { name: Delivery.name, schema: DeliverySchema },
    ]),
  ],
  controllers: [NotificationController],
  providers: [NotificationService, MailService],
})
export class AppModule {}

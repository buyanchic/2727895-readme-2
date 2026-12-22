import {
  Controller,
  Headers,
  Post,
  UnauthorizedException,
} from '@nestjs/common';
import { ApiHeader, ApiTags } from '@nestjs/swagger';
import { ConfigService } from '@nestjs/config';
import { Ctx, EventPattern, Payload, RmqContext } from '@nestjs/microservices';
import {
  IsEmail,
  IsISO8601,
  IsNotEmpty,
  IsString,
  validate,
} from 'class-validator';
import { plainToInstance } from 'class-transformer';
import { NotificationService } from './notification.service';
import { timingSafeEqual } from 'node:crypto';
class RegisteredEvent {
  @IsString() @IsNotEmpty() userId!: string;
  @IsEmail() email!: string;
  @IsString() @IsNotEmpty() name!: string;
}
class PublishedEvent {
  @IsString() @IsNotEmpty() postId!: string;
  @IsString() @IsNotEmpty() authorId!: string;
  @IsString() @IsNotEmpty() title!: string;
  @IsISO8601() publishedAt!: string;
}
@ApiTags('notifications')
@Controller('notifications')
export class NotificationController {
  constructor(
    private readonly service: NotificationService,
    private readonly config: ConfigService,
  ) {}
  @EventPattern('users.registered')
  async registered(
    @Payload() event: RegisteredEvent,
    @Ctx() context: RmqContext,
  ) {
    if ((await validate(plainToInstance(RegisteredEvent, event))).length) {
      context.getChannelRef().nack(context.getMessage(), false, false);
      return;
    }
    try {
      await this.service.register(event);
      context.getChannelRef().ack(context.getMessage());
    } catch (error) {
      context.getChannelRef().nack(context.getMessage(), false, true);
      throw error;
    }
  }
  @EventPattern('blog.published')
  async published(
    @Payload() event: PublishedEvent,
    @Ctx() context: RmqContext,
  ) {
    if ((await validate(plainToInstance(PublishedEvent, event))).length) {
      context.getChannelRef().nack(context.getMessage(), false, false);
      return;
    }
    try {
      await this.service.publish(event);
      context.getChannelRef().ack(context.getMessage());
    } catch (error) {
      context.getChannelRef().nack(context.getMessage(), false, true);
      throw error;
    }
  }
  @Post('send')
  @ApiHeader({ name: 'x-cron-secret', required: true })
  send(@Headers('x-cron-secret') token: string) {
    const expected = Buffer.from(
      this.config.getOrThrow<string>('NOTIFY_CRON_SECRET'),
    );
    const actual = Buffer.from(token ?? '');
    if (expected.length !== actual.length || !timingSafeEqual(expected, actual))
      throw new UnauthorizedException();
    return this.service.sendPending();
  }
}

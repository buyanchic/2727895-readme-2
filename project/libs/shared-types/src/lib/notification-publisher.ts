import { Injectable, OnModuleDestroy, Logger } from '@nestjs/common';
import {
  ClientProxy,
  ClientProxyFactory,
  Transport,
} from '@nestjs/microservices';
import { lastValueFrom, timeout } from 'rxjs';
@Injectable()
export class NotificationPublisher implements OnModuleDestroy {
  private client?: ClientProxy;
  private readonly logger = new Logger(NotificationPublisher.name);
  async emit(pattern: string, data: object) {
    const url = process.env.RABBITMQ_URL;
    const queue = process.env.RABBITMQ_QUEUE;
    if (!url || !queue) {
      this.logger.warn('RabbitMQ is not configured; notification not queued');
      return;
    }
    try {
      this.client ??= ClientProxyFactory.create({
        transport: Transport.RMQ,
        options: {
          urls: [url],
          queue,
          queueOptions: { durable: true },
          persistent: true,
        },
      });
      await lastValueFrom(this.client.emit(pattern, data).pipe(timeout(5000)));
    } catch {
      this.logger.error('Failed to publish ' + pattern);
    }
  }
  async onModuleDestroy() {
    await this.client?.close();
  }
}

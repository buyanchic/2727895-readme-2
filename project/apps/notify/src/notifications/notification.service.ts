import { Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import { Subscriber, PublishedPost, Delivery } from './notification.model';
import { MailService } from './mail.service';
@Injectable()
export class NotificationService {
  private running = false;
  constructor(
    @InjectModel(Subscriber.name)
    private readonly subscribers: Model<Subscriber>,
    @InjectModel(PublishedPost.name)
    private readonly posts: Model<PublishedPost>,
    @InjectModel(Delivery.name) private readonly deliveries: Model<Delivery>,
    private readonly mail: MailService,
  ) {}
  async register(event: { userId: string; email: string; name: string }) {
    await this.subscribers
      .updateOne(
        { userId: event.userId },
        {
          $set: { email: event.email, name: event.name },
          $setOnInsert: { since: new Date() },
        },
        { upsert: true },
      )
      .exec();
  }
  async publish(event: {
    postId: string;
    authorId: string;
    title: string;
    publishedAt: string;
  }) {
    await this.posts
      .updateOne(
        { postId: event.postId },
        {
          $setOnInsert: { ...event, publishedAt: new Date(event.publishedAt) },
        },
        { upsert: true },
      )
      .exec();
  }
  async sendPending() {
    if (this.running) return { sent: 0, running: true };
    this.running = true;
    let sent = 0;
    try {
      for await (const subscriber of this.subscribers.find().cursor()) {
        const posts = await this.posts
          .find({ publishedAt: { $gte: subscriber.since } })
          .sort({ publishedAt: 1 })
          .lean()
          .exec();
        const sentRows = await this.deliveries
          .find({ userId: subscriber.userId, status: 'sent' })
          .lean()
          .exec();
        const alreadySent = new Set(sentRows.map((row) => row.postId));
        const pending = posts.filter((post) => !alreadySent.has(post.postId));
        if (!pending.length) continue;
        await this.mail.send(
          subscriber.email,
          'Новые публикации Readme',
          pending
            .map((post) => post.title + ' — ' + post.publishedAt.toISOString())
            .join('\n'),
        );
        await this.deliveries.bulkWrite(
          pending.map((post) => ({
            updateOne: {
              filter: { userId: subscriber.userId, postId: post.postId },
              update: { $set: { status: 'sent' } },
              upsert: true,
            },
          })),
        );
        sent++;
      }
      return { sent };
    } finally {
      this.running = false;
    }
  }
}

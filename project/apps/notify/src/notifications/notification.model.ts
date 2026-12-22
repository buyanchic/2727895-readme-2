import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
@Schema({ collection: 'notification-subscribers' })
export class Subscriber {
  @Prop({ required: true, unique: true }) userId!: string;
  @Prop({ required: true }) email!: string;
  @Prop({ required: true }) name!: string;
  @Prop({ required: true, default: Date.now }) since!: Date;
}
export const SubscriberSchema = SchemaFactory.createForClass(Subscriber);
@Schema({ collection: 'notification-posts' })
export class PublishedPost {
  @Prop({ required: true, unique: true }) postId!: string;
  @Prop({ required: true }) authorId!: string;
  @Prop({ required: true }) title!: string;
  @Prop({ required: true }) publishedAt!: Date;
}
export const PublishedPostSchema = SchemaFactory.createForClass(PublishedPost);
@Schema({ collection: 'notification-deliveries' })
export class Delivery {
  @Prop({ required: true }) userId!: string;
  @Prop({ required: true }) postId!: string;
  @Prop({ required: true, enum: ['pending', 'sent'], default: 'pending' })
  status!: string;
}
export const DeliverySchema = SchemaFactory.createForClass(Delivery);
DeliverySchema.index({ userId: 1, postId: 1 }, { unique: true });

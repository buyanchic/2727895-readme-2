import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import type { User } from '@project/shared-types';
@Schema({ collection: 'users', versionKey: false })
export class UserModel implements User {
  @Prop({ required: true, unique: true }) id!: string;
  @Prop({ required: true, unique: true, trim: true, lowercase: true })
  email!: string;
  @Prop({ required: true, minlength: 3, maxlength: 50 }) name!: string;
  @Prop() avatarId?: string;
  @Prop({ required: true, select: false }) passwordHash!: string;
  @Prop({ required: true }) createdAt!: string;
}
export const UserSchema = SchemaFactory.createForClass(UserModel);
@Schema({ collection: 'subscriptions', versionKey: false })
export class SubscriptionModel {
  @Prop({ required: true }) followerId!: string;
  @Prop({ required: true, index: true }) authorId!: string;
}
export const SubscriptionSchema =
  SchemaFactory.createForClass(SubscriptionModel);
SubscriptionSchema.index({ followerId: 1, authorId: 1 }, { unique: true });

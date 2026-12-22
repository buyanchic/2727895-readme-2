import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import type { PostType, PostStatus } from '@project/shared-types';
export class CreatePostDto {
  @ApiProperty() authorId!: string;
  @ApiProperty({ enum: ['video', 'text', 'quote', 'photo', 'link'] })
  type!: PostType;
  @ApiPropertyOptional({ enum: ['published', 'draft'] }) status?: PostStatus;
  @ApiPropertyOptional() title?: string;
  @ApiPropertyOptional() announcement?: string;
  @ApiPropertyOptional() text?: string;
  @ApiPropertyOptional() quote?: string;
  @ApiPropertyOptional() quoteAuthor?: string;
  @ApiPropertyOptional() url?: string;
  @ApiPropertyOptional() fileId?: string;
  @ApiPropertyOptional() description?: string;
  @ApiPropertyOptional({ type: [String] }) tags?: string[];
}
export class UpdatePostDto extends CreatePostDto {}
export class CreateCommentDto {
  @ApiProperty() authorId!: string;
  @ApiProperty() text!: string;
}
export class UserIdDto {
  @ApiProperty() userId!: string;
}

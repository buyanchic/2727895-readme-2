import { ApiProperty, ApiPropertyOptional, PartialType } from '@nestjs/swagger';
import {
  IsString,
  IsISO8601,
  IsNotEmpty,
  IsOptional,
  IsIn,
  IsArray,
  ArrayMaxSize,
  IsInt,
  Min,
  Max,
  Length,
} from 'class-validator';
import { Type } from 'class-transformer';
import type { PostType, PostStatus } from '@project/shared-types';
const postTypes = ['video', 'text', 'quote', 'photo', 'link'];
const statuses = ['published', 'draft'];
export class CreatePostDto {
  @ApiProperty() @IsString() @IsNotEmpty() authorId!: string;
  @ApiProperty({ enum: postTypes }) @IsIn(postTypes) type!: PostType;
  @ApiPropertyOptional({ enum: statuses })
  @IsOptional()
  @IsIn(statuses)
  status?: PostStatus;
  @ApiPropertyOptional() @IsOptional() @IsString() title?: string;
  @ApiPropertyOptional() @IsOptional() @IsString() announcement?: string;
  @ApiPropertyOptional() @IsOptional() @IsString() text?: string;
  @ApiPropertyOptional() @IsOptional() @IsString() quote?: string;
  @ApiPropertyOptional() @IsOptional() @IsString() quoteAuthor?: string;
  @ApiPropertyOptional() @IsOptional() @IsString() url?: string;
  @ApiPropertyOptional() @IsOptional() @IsString() fileId?: string;
  @ApiPropertyOptional() @IsOptional() @IsString() description?: string;
  @ApiPropertyOptional({ type: [String] })
  @IsOptional()
  @IsArray()
  @ArrayMaxSize(8)
  @IsString({ each: true })
  tags?: string[];
}
export class UpdatePostDto extends PartialType(CreatePostDto) {
  @ApiPropertyOptional({ format: 'date-time' })
  @IsOptional()
  @IsISO8601()
  publishedAt?: string;
  @ApiProperty() @IsString() @IsNotEmpty() override authorId!: string;
}
export class CreateCommentDto {
  @ApiProperty() @IsString() @IsNotEmpty() authorId!: string;
  @ApiProperty() @IsString() @Length(10, 300) text!: string;
}
export class UserIdDto {
  @ApiProperty() @IsString() @IsNotEmpty() userId!: string;
}
export class PostQueryDto {
  @ApiPropertyOptional() @IsOptional() @IsString() authorIds?: string;
  @ApiPropertyOptional() @IsOptional() @IsString() authorId?: string;
  @ApiPropertyOptional({ enum: postTypes })
  @IsOptional()
  @IsIn(postTypes)
  type?: PostType;
  @ApiPropertyOptional() @IsOptional() @IsString() tag?: string;
  @ApiPropertyOptional({ enum: ['date', 'likes', 'comments'] })
  @IsOptional()
  @IsIn(['date', 'likes', 'comments'])
  sort?: string;
  @ApiPropertyOptional({ minimum: 1, default: 1 })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  page?: number;
  @ApiPropertyOptional({ minimum: 1, maximum: 25, default: 25 })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(25)
  limit?: number;
  @ApiPropertyOptional({ enum: statuses })
  @IsOptional()
  @IsIn(statuses)
  status?: PostStatus;
  @ApiPropertyOptional() @IsOptional() @IsString() search?: string;
}
export class CommentQueryDto {
  @ApiPropertyOptional({ minimum: 1, default: 1 })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  page?: number;
}

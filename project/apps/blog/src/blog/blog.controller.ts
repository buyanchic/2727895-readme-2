import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  Param,
  Patch,
  Post,
  Query,
} from '@nestjs/common';
import { ApiTags, ApiQuery } from '@nestjs/swagger';
import {
  CreatePostDto,
  UpdatePostDto,
  CreateCommentDto,
  UserIdDto,
  PostQueryDto,
  CommentQueryDto,
} from './blog.dto';
import { BlogService } from './blog.service';
@ApiTags('posts')
@Controller('posts')
export class BlogController {
  constructor(private readonly service: BlogService) {}
  @Post() create(@Body() dto: CreatePostDto) {
    return this.service.create(dto);
  }
  @Get()
  @ApiQuery({ name: 'authorId', required: false })
  @ApiQuery({ name: 'type', required: false })
  @ApiQuery({ name: 'sort', required: false })
  @ApiQuery({ name: 'tag', required: false })
  @ApiQuery({ name: 'page', required: false })
  @ApiQuery({ name: 'limit', required: false })
  @ApiQuery({ name: 'status', required: false })
  list(@Query() query: PostQueryDto) {
    return this.service.list(query);
  }
  @Get('search') @ApiQuery({ name: 'q', required: true }) search(
    @Query('q') q: string,
  ) {
    return q ? this.service.list({ search: q, limit: 20 }) : [];
  }
  @Get(':id') detail(@Param('id') id: string) {
    return this.service.detail(id);
  }
  @Patch(':id') update(@Param('id') id: string, @Body() dto: UpdatePostDto) {
    return this.service.update(id, dto);
  }
  @Delete(':id')
  @HttpCode(204)
  @ApiQuery({ name: 'userId', required: true })
  remove(@Param('id') id: string, @Query('userId') userId: string) {
    return this.service.remove(id, userId);
  }
  @Post(':id/reposts') repost(@Param('id') id: string, @Body() dto: UserIdDto) {
    return this.service.repost(id, dto.userId);
  }
  @Get(':id/comments') @ApiQuery({ name: 'page', required: false }) comments(
    @Param('id') id: string,
    @Query() query: CommentQueryDto,
  ) {
    return this.service.comments(id, query.page);
  }
  @Post(':id/comments') comment(
    @Param('id') id: string,
    @Body() dto: CreateCommentDto,
  ) {
    return this.service.comment(id, dto);
  }
  @Delete(':id/comments/:commentId')
  @HttpCode(204)
  @ApiQuery({ name: 'userId', required: true })
  removeComment(
    @Param('id') id: string,
    @Param('commentId') commentId: string,
    @Query('userId') userId: string,
  ) {
    return this.service.removeComment(id, commentId, userId);
  }
  @Post(':id/likes') @HttpCode(204) like(
    @Param('id') id: string,
    @Body() dto: UserIdDto,
  ) {
    return this.service.like(id, dto.userId);
  }
  @Delete(':id/likes')
  @HttpCode(204)
  @ApiQuery({ name: 'userId', required: true })
  unlike(@Param('id') id: string, @Query('userId') userId: string) {
    return this.service.unlike(id, userId);
  }
}

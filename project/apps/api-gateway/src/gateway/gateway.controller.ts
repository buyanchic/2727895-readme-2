import {
  Body,
  Controller,
  Delete,
  Get,
  Headers,
  HttpCode,
  Param,
  Patch,
  Post,
  Query,
  UploadedFile,
  UseInterceptors,
  StreamableFile,
  BadRequestException,
  ForbiddenException,
} from '@nestjs/common';
import {
  ApiBearerAuth,
  ApiTags,
  ApiBody,
  ApiConsumes,
  ApiQuery,
} from '@nestjs/swagger';
import { FileInterceptor } from '@nestjs/platform-express';
import type { FileInfo } from '@project/shared-types';
import { GatewayService } from './gateway.service';
const pathId = encodeURIComponent;
const queryString = (query: Record<string, string>) =>
  new URLSearchParams(query).toString();
type Upload = {
  originalname: string;
  buffer: Buffer;
  size: number;
  mimetype: string;
};
@ApiTags('users')
@Controller('users')
export class UsersGatewayController {
  constructor(private readonly gateway: GatewayService) {}
  @Post('register')
  @ApiBody({
    schema: {
      type: 'object',
      required: ['email', 'password', 'name'],
      properties: {
        email: { type: 'string' },
        password: { type: 'string' },
        name: { type: 'string' },
        avatarId: { type: 'string' },
      },
    },
  })
  async register(
    @Body() body: Record<string, unknown>,
    @Headers('authorization') auth: string,
  ) {
    if (auth) {
      await this.gateway.identity(auth);
      throw new ForbiddenException('Регистрация доступна анонимным клиентам');
    }
    if (body.avatarId !== undefined) {
      if (typeof body.avatarId !== 'string')
        throw new BadRequestException('Некорректный идентификатор аватара');
      const avatar = await this.gateway.call<FileInfo>(
        'files',
        '/files/' + pathId(body.avatarId),
      );
      if (avatar.size > 500 * 1024)
        throw new BadRequestException('Аватар не более 500 КБ');
    }
    return this.gateway.call('users', '/users/register', 'POST', body);
  }
  @Post('avatar')
  @ApiConsumes('multipart/form-data')
  @ApiBody({
    schema: {
      type: 'object',
      required: ['file'],
      properties: { file: { type: 'string', format: 'binary' } },
    },
  })
  @UseInterceptors(
    FileInterceptor('file', { limits: { fileSize: 500 * 1024, files: 1 } }),
  )
  async avatar(@UploadedFile() file: Upload) {
    if (!file) throw new BadRequestException('Не передан файл');
    const form = new FormData();
    form.append(
      'file',
      new Blob([new Uint8Array(file.buffer)], { type: file.mimetype }),
      file.originalname,
    );
    return this.gateway.call('files', '/files', 'POST', form);
  }
  @Post('login')
  @HttpCode(200)
  @ApiBody({
    schema: {
      type: 'object',
      required: ['email', 'password'],
      properties: { email: { type: 'string' }, password: { type: 'string' } },
    },
  })
  login(@Body() body: object) {
    return this.gateway.call('users', '/users/login', 'POST', body);
  }
  @Post('refresh')
  @HttpCode(200)
  @ApiBody({
    schema: {
      type: 'object',
      properties: { refreshToken: { type: 'string' } },
      required: ['refreshToken'],
    },
  })
  refresh(@Body() body: object) {
    return this.gateway.call('users', '/users/refresh', 'POST', body);
  }
  @Get('check')
  @ApiBearerAuth()
  check(@Headers('authorization') auth: string) {
    return this.gateway.identity(auth);
  }
  @Get(':id') detail(@Param('id') id: string) {
    return this.gateway.profile(id);
  }
  @Patch(':id/password')
  @ApiBody({
    schema: {
      type: 'object',
      required: ['currentPassword', 'newPassword'],
      properties: {
        currentPassword: { type: 'string' },
        newPassword: { type: 'string' },
      },
    },
  })
  @HttpCode(204)
  @ApiBearerAuth()
  async password(
    @Param('id') id: string,
    @Headers('authorization') auth: string,
    @Body() body: object,
  ) {
    await this.gateway.owner(id, auth);
    return this.gateway.call(
      'users',
      '/users/' + pathId(id) + '/password',
      'PATCH',
      body,
      auth,
    );
  }
  @Post(':id/subscriptions/:authorId')
  @HttpCode(204)
  @ApiBearerAuth()
  async follow(
    @Param('id') id: string,
    @Param('authorId') authorId: string,
    @Headers('authorization') auth: string,
  ) {
    await this.gateway.owner(id, auth);
    return this.gateway.call(
      'users',
      '/users/' + pathId(id) + '/subscriptions/' + pathId(authorId),
      'POST',
      undefined,
      auth,
    );
  }
  @Delete(':id/subscriptions/:authorId')
  @HttpCode(204)
  @ApiBearerAuth()
  async unfollow(
    @Param('id') id: string,
    @Param('authorId') authorId: string,
    @Headers('authorization') auth: string,
  ) {
    await this.gateway.owner(id, auth);
    return this.gateway.call(
      'users',
      '/users/' + pathId(id) + '/subscriptions/' + pathId(authorId),
      'DELETE',
      undefined,
      auth,
    );
  }
  @Get(':id/subscriptions')
  @ApiBearerAuth()
  async following(
    @Param('id') id: string,
    @Headers('authorization') auth: string,
  ) {
    await this.gateway.owner(id, auth);
    return this.gateway.call(
      'users',
      '/users/' + pathId(id) + '/subscriptions',
    );
  }
}
@ApiTags('posts')
@Controller('posts')
export class PostsGatewayController {
  constructor(private readonly gateway: GatewayService) {}
  private async checkFile(body: Record<string, unknown>) {
    if (body.fileId !== undefined) {
      if (typeof body.fileId !== 'string')
        throw new BadRequestException('Некорректный файл');
      await this.gateway.call('files', '/files/' + pathId(body.fileId));
    }
  }
  @Get()
  @ApiQuery({ name: 'page', required: false })
  @ApiQuery({ name: 'limit', required: false })
  @ApiQuery({ name: 'type', required: false })
  @ApiQuery({ name: 'tag', required: false })
  @ApiQuery({ name: 'authorId', required: false })
  @ApiQuery({ name: 'status', required: false })
  @ApiQuery({ name: 'sort', required: false })
  async list(
    @Query() query: Record<string, string>,
    @Headers('authorization') auth: string,
  ) {
    delete query.authorIds;
    if (query.status === 'draft') {
      const user = await this.gateway.identity(auth);
      query.authorId = user.id;
    }
    return this.gateway.listPosts('/posts?' + queryString(query));
  }
  @Get('search')
  @ApiQuery({ name: 'q', required: true })
  search(@Query('q') q: string) {
    return this.gateway.listPosts('/posts/search?q=' + pathId(q ?? ''));
  }
  @Get('feed')
  @ApiBearerAuth()
  async feed(
    @Headers('authorization') auth: string,
    @Query() query: Record<string, string>,
  ) {
    const me = await this.gateway.identity(auth);
    const following = await this.gateway.call<string[]>(
      'users',
      '/users/' + pathId(me.id) + '/subscriptions',
    );
    return this.gateway.listPosts(
      '/posts?' +
        queryString({
          ...query,
          status: 'published',
          authorIds: [...new Set([me.id, ...following])].join(','),
        }),
    );
  }
  @Get(':id') detail(
    @Param('id') id: string,
    @Headers('authorization') auth: string,
  ) {
    return this.gateway.publicPost(id, auth);
  }
  @Post()
  @ApiBearerAuth()
  @ApiBody({
    schema: {
      type: 'object',
      required: ['type'],
      properties: {
        type: {
          type: 'string',
          enum: ['text', 'video', 'quote', 'photo', 'link'],
        },
        title: { type: 'string' },
        text: { type: 'string' },
        announcement: { type: 'string' },
        quote: { type: 'string' },
        quoteAuthor: { type: 'string' },
        url: { type: 'string' },
        fileId: { type: 'string' },
        description: { type: 'string' },
        tags: { type: 'array', items: { type: 'string' } },
        status: { type: 'string' },
      },
    },
  })
  async create(
    @Body() body: Record<string, unknown>,
    @Headers('authorization') auth: string,
  ) {
    const user = await this.gateway.identity(auth);
    await this.checkFile(body);
    return this.gateway.call('blog', '/posts', 'POST', {
      ...body,
      authorId: user.id,
    });
  }
  @Patch(':id')
  @ApiBearerAuth()
  async update(
    @Param('id') id: string,
    @Body() body: Record<string, unknown>,
    @Headers('authorization') auth: string,
  ) {
    const user = await this.gateway.identity(auth);
    await this.checkFile(body);
    return this.gateway.call('blog', '/posts/' + pathId(id), 'PATCH', {
      ...body,
      authorId: user.id,
    });
  }
  @Delete(':id')
  @HttpCode(204)
  @ApiBearerAuth()
  async remove(
    @Param('id') id: string,
    @Headers('authorization') auth: string,
  ) {
    const user = await this.gateway.identity(auth);
    return this.gateway.call(
      'blog',
      '/posts/' + pathId(id) + '?userId=' + pathId(user.id),
      'DELETE',
    );
  }
  @Post(':id/reposts')
  @ApiBearerAuth()
  async repost(
    @Param('id') id: string,
    @Headers('authorization') auth: string,
  ) {
    const user = await this.gateway.identity(auth);
    return this.gateway.call(
      'blog',
      '/posts/' + pathId(id) + '/reposts',
      'POST',
      { userId: user.id },
    );
  }
  @Get(':id/comments')
  @ApiQuery({ name: 'page', required: false })
  comments(@Param('id') id: string, @Query('page') page = '1') {
    return this.gateway.call(
      'blog',
      '/posts/' + pathId(id) + '/comments?page=' + pathId(page),
    );
  }
  @Post(':id/comments')
  @ApiBearerAuth()
  @ApiBody({
    schema: {
      type: 'object',
      required: ['text'],
      properties: { text: { type: 'string' } },
    },
  })
  async comment(
    @Param('id') id: string,
    @Body() body: Record<string, unknown>,
    @Headers('authorization') auth: string,
  ) {
    const user = await this.gateway.identity(auth);
    return this.gateway.call(
      'blog',
      '/posts/' + pathId(id) + '/comments',
      'POST',
      { ...body, authorId: user.id },
    );
  }
  @Delete(':id/comments/:commentId')
  @HttpCode(204)
  @ApiBearerAuth()
  async deleteComment(
    @Param('id') id: string,
    @Param('commentId') commentId: string,
    @Headers('authorization') auth: string,
  ) {
    const user = await this.gateway.identity(auth);
    return this.gateway.call(
      'blog',
      '/posts/' +
        pathId(id) +
        '/comments/' +
        pathId(commentId) +
        '?userId=' +
        pathId(user.id),
      'DELETE',
    );
  }
  @Post(':id/likes')
  @HttpCode(204)
  @ApiBearerAuth()
  async like(@Param('id') id: string, @Headers('authorization') auth: string) {
    const user = await this.gateway.identity(auth);
    return this.gateway.call(
      'blog',
      '/posts/' + pathId(id) + '/likes',
      'POST',
      { userId: user.id },
    );
  }
  @Delete(':id/likes')
  @HttpCode(204)
  @ApiBearerAuth()
  async unlike(
    @Param('id') id: string,
    @Headers('authorization') auth: string,
  ) {
    const user = await this.gateway.identity(auth);
    return this.gateway.call(
      'blog',
      '/posts/' + pathId(id) + '/likes?userId=' + pathId(user.id),
      'DELETE',
    );
  }
}
@ApiTags('files')
@Controller('files')
export class FilesGatewayController {
  constructor(private readonly gateway: GatewayService) {}
  @Post()
  @ApiBearerAuth()
  @ApiConsumes('multipart/form-data')
  @ApiBody({
    schema: {
      type: 'object',
      required: ['file'],
      properties: { file: { type: 'string', format: 'binary' } },
    },
  })
  @UseInterceptors(
    FileInterceptor('file', { limits: { fileSize: 1048576, files: 1 } }),
  )
  async upload(
    @UploadedFile() file: Upload,
    @Headers('authorization') auth: string,
  ) {
    await this.gateway.identity(auth);
    if (!file) throw new BadRequestException('Не передан файл');
    const form = new FormData();
    form.append(
      'file',
      new Blob([new Uint8Array(file.buffer)], { type: file.mimetype }),
      file.originalname,
    );
    return this.gateway.call('files', '/files', 'POST', form);
  }
  @Get(':id') detail(@Param('id') id: string) {
    return this.gateway.call('files', '/files/' + pathId(id));
  }
  @Get(':id/download') async download(@Param('id') id: string) {
    const response = await this.gateway.response(
      'files',
      '/files/' + pathId(id) + '/download',
    );
    return new StreamableFile(Buffer.from(await response.arrayBuffer()), {
      type: response.headers.get('content-type') ?? 'application/octet-stream',
    });
  }
}

@ApiTags('notifications')
@Controller('notifications')
export class NotificationsGatewayController {
  constructor(private readonly gateway: GatewayService) {}
  @Post('send')
  @ApiBearerAuth()
  send(@Headers('authorization') auth: string) {
    return this.gateway.sendNewsletter(auth);
  }
}

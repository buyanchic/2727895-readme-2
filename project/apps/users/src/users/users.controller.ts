import { NotificationPublisher } from '@project/shared-types';
import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  Param,
  Patch,
  Post,
  Req,
  UseGuards,
  ForbiddenException,
  ParseUUIDPipe,
} from '@nestjs/common';
import {
  ApiOperation,
  ApiTags,
  ApiBearerAuth,
  ApiOkResponse,
} from '@nestjs/swagger';
import {
  ChangePasswordDto,
  LoginUserDto,
  RegisterUserDto,
  RefreshTokenDto,
  TokenPairDto,
} from './user.dto';
import { TokenService } from './token.service';
import { AccessGuard } from './access.guard';
import { UsersService } from './users.service';
@ApiTags('users')
@Controller('users')
export class UsersController {
  constructor(
    private readonly service: UsersService,
    private readonly tokens: TokenService,
    private readonly notifications: NotificationPublisher,
  ) {}
  @Post('register')
  @ApiOperation({ summary: 'Регистрация пользователя' })
  async register(@Body() dto: RegisterUserDto) {
    const user = await this.service.register(dto);
    await this.notifications.emit('users.registered', {
      userId: user.id,
      email: user.email,
      name: user.name,
    });
    return user;
  }
  @Post('login')
  @HttpCode(200)
  @ApiOperation({ summary: 'Проверка учётных данных и выдача JWT' })
  @ApiOkResponse({ type: TokenPairDto })
  async login(@Body() dto: LoginUserDto) {
    const user = await this.service.login(dto);
    return this.tokens.issue(user.id);
  }
  @Post('refresh')
  @HttpCode(200)
  @ApiOkResponse({ type: TokenPairDto })
  async refresh(@Body() dto: RefreshTokenDto) {
    const claims = await this.tokens.verify(dto.refreshToken, 'refresh');
    await this.service.detail(claims.sub);
    return this.tokens.issue(claims.sub);
  }
  @Get('check')
  @UseGuards(AccessGuard)
  @ApiBearerAuth()
  check(@Req() request: { user: { sub: string } }) {
    return this.service.detail(request.user.sub);
  }
  private ensureOwner(id: string, request: { user: { sub: string } }) {
    if (id !== request.user.sub) throw new ForbiddenException();
  }
  @Get(':id')
  @ApiOperation({ summary: 'Профиль без хеша пароля' })
  detail(@Param('id', ParseUUIDPipe) id: string) {
    return this.service.detail(id);
  }
  @Patch(':id/password')
  @HttpCode(204)
  @UseGuards(AccessGuard)
  @ApiBearerAuth()
  changePassword(
    @Req() request: { user: { sub: string } },
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: ChangePasswordDto,
  ) {
    this.ensureOwner(id, request);
    return this.service.changePassword(id, dto);
  }
  @Post(':id/subscriptions/:authorId')
  @HttpCode(204)
  @UseGuards(AccessGuard)
  @ApiBearerAuth()
  follow(
    @Req() request: { user: { sub: string } },
    @Param('id', ParseUUIDPipe) id: string,
    @Param('authorId', ParseUUIDPipe) authorId: string,
  ) {
    this.ensureOwner(id, request);
    return this.service.follow(id, authorId);
  }
  @Delete(':id/subscriptions/:authorId')
  @HttpCode(204)
  @UseGuards(AccessGuard)
  @ApiBearerAuth()
  unfollow(
    @Req() request: { user: { sub: string } },
    @Param('id', ParseUUIDPipe) id: string,
    @Param('authorId', ParseUUIDPipe) authorId: string,
  ) {
    this.ensureOwner(id, request);
    return this.service.unfollow(id, authorId);
  }
  @Get(':id/subscriptions')
  following(@Param('id', ParseUUIDPipe) id: string) {
    return this.service.following(id);
  }
}

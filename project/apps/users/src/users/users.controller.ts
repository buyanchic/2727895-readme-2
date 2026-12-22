import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  Param,
  Patch,
  Post,
} from '@nestjs/common';
import { ApiOperation, ApiTags } from '@nestjs/swagger';
import { ChangePasswordDto, LoginUserDto, RegisterUserDto } from './user.dto';
import { UsersService } from './users.service';
@ApiTags('users')
@Controller('users')
export class UsersController {
  constructor(private readonly service: UsersService) {}
  @Post('register')
  @ApiOperation({ summary: 'Регистрация пользователя' })
  register(@Body() dto: RegisterUserDto) {
    return this.service.register(dto);
  }
  @Post('login')
  @HttpCode(200)
  @ApiOperation({ summary: 'Проверка учётных данных (JWT — следующий этап)' })
  login(@Body() dto: LoginUserDto) {
    return this.service.login(dto);
  }
  @Get(':id')
  @ApiOperation({ summary: 'Профиль без хеша пароля' })
  detail(@Param('id') id: string) {
    return this.service.detail(id);
  }
  @Patch(':id/password')
  @HttpCode(204)
  changePassword(@Param('id') id: string, @Body() dto: ChangePasswordDto) {
    return this.service.changePassword(id, dto);
  }
  @Post(':id/subscriptions/:authorId')
  @HttpCode(204)
  follow(@Param('id') id: string, @Param('authorId') authorId: string) {
    return this.service.follow(id, authorId);
  }
  @Delete(':id/subscriptions/:authorId')
  @HttpCode(204)
  unfollow(@Param('id') id: string, @Param('authorId') authorId: string) {
    return this.service.unfollow(id, authorId);
  }
  @Get(':id/subscriptions')
  following(@Param('id') id: string) {
    return this.service.following(id);
  }
}

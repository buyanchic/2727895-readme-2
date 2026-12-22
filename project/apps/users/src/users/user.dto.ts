import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
export class RegisterUserDto {
  @ApiProperty({ example: 'reader@example.org' }) email!: string;
  @ApiProperty({ minLength: 3, maxLength: 50 }) name!: string;
  @ApiProperty({ minLength: 6, maxLength: 12, writeOnly: true })
  password!: string;
  @ApiPropertyOptional() avatarId?: string;
}
export class LoginUserDto {
  @ApiProperty() email!: string;
  @ApiProperty({ writeOnly: true }) password!: string;
}
export class ChangePasswordDto {
  @ApiProperty({ writeOnly: true }) currentPassword!: string;
  @ApiProperty({ writeOnly: true, minLength: 6, maxLength: 12 })
  newPassword!: string;
}

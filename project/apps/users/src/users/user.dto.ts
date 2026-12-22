import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import {
  IsEmail,
  IsString,
  Length,
  IsOptional,
  IsNotEmpty,
  IsJWT,
} from 'class-validator';
export class RegisterUserDto {
  @ApiProperty({ example: 'reader@example.org' }) @IsEmail() email!: string;
  @ApiProperty({ minLength: 3, maxLength: 50 })
  @IsString()
  @Length(3, 50)
  name!: string;
  @ApiProperty({ minLength: 6, maxLength: 12, writeOnly: true })
  @IsString()
  @Length(6, 12)
  password!: string;
  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  @IsNotEmpty()
  avatarId?: string;
}
export class LoginUserDto {
  @ApiProperty() @IsEmail() email!: string;
  @ApiProperty({ writeOnly: true })
  @IsString()
  @Length(6, 12)
  password!: string;
}
export class ChangePasswordDto {
  @ApiProperty({ writeOnly: true })
  @IsString()
  @Length(6, 12)
  currentPassword!: string;
  @ApiProperty({ writeOnly: true, minLength: 6, maxLength: 12 })
  @IsString()
  @Length(6, 12)
  newPassword!: string;
}
export class RefreshTokenDto {
  @ApiProperty({ writeOnly: true }) @IsJWT() refreshToken!: string;
}
export class TokenPairDto {
  @ApiProperty() accessToken!: string;
  @ApiProperty() refreshToken!: string;
}

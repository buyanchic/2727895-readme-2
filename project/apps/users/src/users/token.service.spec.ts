import { ConfigService } from '@nestjs/config';
import { JwtService } from '@nestjs/jwt';
import { TokenService } from './token.service';
import { randomBytes } from 'node:crypto';
import { validate } from 'class-validator';
import { RegisterUserDto } from './user.dto';
describe('JWT and validation', () => {
  it('separates access and refresh tokens and rejects altered tokens', async () => {
    const config = new ConfigService({
      JWT_ACCESS_SECRET: randomBytes(32).toString('hex'),
      JWT_REFRESH_SECRET: randomBytes(32).toString('hex'),
    });
    const tokens = new TokenService(new JwtService(), config);
    const pair = await tokens.issue('reader');
    expect((await tokens.verify(pair.accessToken, 'access')).sub).toBe(
      'reader',
    );
    expect((await tokens.verify(pair.refreshToken, 'refresh')).type).toBe(
      'refresh',
    );
    await expect(tokens.verify(pair.refreshToken, 'access')).rejects.toThrow();
    await expect(
      tokens.verify(pair.accessToken + 'invalid', 'access'),
    ).rejects.toThrow();
  });
  it('rejects invalid registration input', async () => {
    const dto = Object.assign(new RegisterUserDto(), {
      email: 'invalid',
      name: 'x',
      password: 'x',
    });
    expect(await validate(dto)).toHaveLength(3);
  });
});

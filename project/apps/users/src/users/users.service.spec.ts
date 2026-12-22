import { UsersService } from './users.service';
import { UserRepository } from './user.repository';
describe('UsersService', () => {
  it('registers and authenticates without exposing password hashes', async () => {
    const service = new UsersService(new UserRepository());
    const dto = {
      email: 'test@example.org',
      name: 'Reader',
      password: 'secret',
    };
    const user = await service.register(dto);
    expect(user).not.toHaveProperty('passwordHash');
    expect(await service.login(dto)).toEqual(user);
    await expect(
      service.login({ ...dto, password: 'wrong' }),
    ).rejects.toThrow();
    await expect(service.register(dto)).rejects.toThrow();
    expect(service.detail(user.id)).not.toHaveProperty('passwordHash');
  });
});

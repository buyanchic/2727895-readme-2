import { ConfigService } from '@nestjs/config';
import { GatewayService } from './gateway.service';
describe('GatewayService', () => {
  afterEach(() => jest.restoreAllMocks());
  it('checks identity by access token and forwards only to configured services', async () => {
    const fetcher = jest
      .spyOn(global, 'fetch')
      .mockResolvedValue(
        new Response(JSON.stringify({ id: 'author', name: 'Reader' }), {
          headers: { 'content-type': 'application/json' },
        }),
      );
    const gateway = new GatewayService(
      new ConfigService({ USERS_URL: 'http://localhost:3001/api' }),
    );
    expect(await gateway.identity('Bearer example')).toMatchObject({
      id: 'author',
    });
    expect(fetcher).toHaveBeenCalledWith(
      'http://localhost:3001/api/users/check',
      expect.objectContaining({ headers: { authorization: 'Bearer example' } }),
    );
    await expect(gateway.owner('other', 'Bearer example')).rejects.toThrow();
    await expect(gateway.identity('')).rejects.toThrow();
  });
  it('preserves the service error status', async () => {
    jest
      .spyOn(global, 'fetch')
      .mockResolvedValue(
        new Response(JSON.stringify({ message: 'not found' }), {
          status: 404,
          headers: { 'content-type': 'application/json' },
        }),
      );
    const gateway = new GatewayService(new ConfigService());
    await expect(gateway.call('blog', '/posts/unknown')).rejects.toMatchObject({
      status: 404,
    });
  });
});

import { ConfigService } from '@nestjs/config';
import { RmqContext } from '@nestjs/microservices';
import { NotificationController } from './notification.controller';
import { NotificationService } from './notification.service';
import { randomBytes } from 'node:crypto';
describe('NotificationController', () => {
  it('acknowledges persisted registration events and rejects invalid payloads', async () => {
    const register = jest.fn().mockResolvedValue(undefined),
      ack = jest.fn(),
      nack = jest.fn();
    const controller = new NotificationController(
      { register } as unknown as NotificationService,
      new ConfigService(),
    );
    const context = {
      getChannelRef: () => ({ ack, nack }),
      getMessage: () => ({}),
    } as unknown as RmqContext;
    await controller.registered(
      { userId: 'reader', email: 'reader@example.org', name: 'Reader' },
      context,
    );
    expect(register).toHaveBeenCalledTimes(1);
    expect(ack).toHaveBeenCalledTimes(1);
    await controller.registered(
      { userId: 'reader', email: 'bad', name: '' },
      context,
    );
    expect(register).toHaveBeenCalledTimes(1);
    expect(nack).toHaveBeenCalledWith({}, false, false);
  });
  it('allows only the configured cron caller', async () => {
    const secret = randomBytes(32).toString('hex'),
      sendPending = jest.fn().mockResolvedValue({ sent: 1 });
    const controller = new NotificationController(
      { sendPending } as unknown as NotificationService,
      new ConfigService({ NOTIFY_CRON_SECRET: secret }),
    );
    expect(() => controller.send('wrong')).toThrow();
    expect(await controller.send(secret)).toEqual({ sent: 1 });
  });
});

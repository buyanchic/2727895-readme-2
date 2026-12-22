import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { createTransport } from 'nodemailer';
@Injectable()
export class MailService {
  constructor(private readonly config: ConfigService) {}
  async send(to: string, subject: string, text: string) {
    const user = this.config.get<string>('SMTP_USER');
    const transport = createTransport({
      host: this.config.getOrThrow<string>('SMTP_HOST'),
      port: Number(this.config.getOrThrow('SMTP_PORT')),
      secure: this.config.get('SMTP_SECURE') === 'true',
      auth: user
        ? { user, pass: this.config.getOrThrow('SMTP_PASSWORD') }
        : undefined,
    });
    await transport.sendMail({
      from: this.config.getOrThrow('SMTP_FROM'),
      to,
      subject,
      text,
    });
  }
}

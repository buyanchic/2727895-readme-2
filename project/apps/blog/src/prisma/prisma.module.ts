import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { PrismaService } from './prisma.service';
@Module({
  imports: [
    ConfigModule.forRoot({
      envFilePath: ['apps/blog/.env', '.env'],
      validate: (env) => {
        if (!env.DATABASE_URL) throw new Error('DATABASE_URL is required');
        return env;
      },
    }),
  ],
  providers: [PrismaService],
  exports: [PrismaService],
})
export class PrismaModule {}

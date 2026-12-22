import { NotificationPublisher } from '@project/shared-types';
import { Module } from '@nestjs/common';
import { BlogController } from './blog.controller';
import { BlogService } from './blog.service';
import { BlogRepository, PrismaBlogRepository } from './blog.repository';
import { PrismaModule } from '../prisma/prisma.module';
@Module({
  imports: [PrismaModule],
  controllers: [BlogController],
  providers: [
    NotificationPublisher,
    BlogService,
    { provide: BlogRepository, useClass: PrismaBlogRepository },
  ],
  exports: [BlogService],
})
export class BlogModule {}

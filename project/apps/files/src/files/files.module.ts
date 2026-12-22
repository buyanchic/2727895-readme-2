import {
  BadRequestException,
  Body,
  Controller,
  Get,
  Injectable,
  Module,
  NotFoundException,
  Param,
  ParseUUIDPipe,
  Post,
} from '@nestjs/common';
import { IsString, IsNotEmpty, IsIn, IsInt, Min, Max } from 'class-validator';
import { ApiProperty, ApiTags } from '@nestjs/swagger';
import { randomUUID } from 'node:crypto';
import type { FileInfo } from '@project/shared-types';
class FileDto {
  @ApiProperty() @IsString() @IsNotEmpty() name!: string;
  @ApiProperty({ enum: ['image/png', 'image/jpeg'] })
  @IsIn(['image/png', 'image/jpeg'])
  mimeType!: string;
  @ApiProperty({ minimum: 1, maximum: 1048576 })
  @IsInt()
  @Min(1)
  @Max(1048576)
  size!: number;
}
@Injectable()
export class FilesRepository {
  private files = new Map<string, FileInfo>();
  find(id: string) {
    return this.files.get(id);
  }
  save(info: FileInfo) {
    this.files.set(info.id, info);
    return info;
  }
}
@Injectable()
export class FilesService {
  constructor(private readonly repository: FilesRepository) {}
  create(dto: FileDto) {
    if (
      !dto?.name ||
      !['image/png', 'image/jpeg'].includes(dto.mimeType) ||
      !Number.isInteger(dto.size) ||
      dto.size <= 0 ||
      dto.size > 1048576
    )
      throw new BadRequestException('Некорректные метаданные изображения');
    return this.repository.save({
      id: randomUUID(),
      name: dto.name,
      mimeType: dto.mimeType,
      size: dto.size,
      createdAt: new Date().toISOString(),
    });
  }
  find(id: string) {
    const info = this.repository.find(id);
    if (!info) throw new NotFoundException();
    return info;
  }
}
@ApiTags('files')
@Controller('files')
export class FilesController {
  constructor(private readonly service: FilesService) {}
  @Post() create(@Body() dto: FileDto) {
    return this.service.create(dto);
  }
  @Get(':id') find(@Param('id', ParseUUIDPipe) id: string) {
    return this.service.find(id);
  }
}
@Module({
  controllers: [FilesController],
  providers: [FilesService, FilesRepository],
  exports: [FilesService],
})
export class FilesModule {}

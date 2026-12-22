import {
  BadRequestException,
  Controller,
  Get,
  Injectable,
  Module,
  NotFoundException,
  Param,
  ParseUUIDPipe,
  Post,
  StreamableFile,
  UploadedFile,
  UseInterceptors,
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import { ApiTags, ApiConsumes, ApiBody } from '@nestjs/swagger';
import { randomUUID } from 'node:crypto';
import { mkdir, writeFile, readFile, unlink } from 'node:fs/promises';
import { createReadStream } from 'node:fs';
import { resolve, basename } from 'node:path';
import type { FileInfo } from '@project/shared-types';
type Upload = {
  originalname: string;
  buffer: Buffer;
  size: number;
  mimetype: string;
};
export function imageMime(buffer: Buffer) {
  if (
    buffer.length >= 8 &&
    buffer.subarray(0, 8).equals(Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]))
  )
    return 'image/png';
  if (
    buffer.length >= 3 &&
    buffer[0] === 255 &&
    buffer[1] === 216 &&
    buffer[2] === 255
  )
    return 'image/jpeg';
  throw new BadRequestException('Разрешены только PNG и JPEG');
}
@Injectable()
export class FilesRepository {
  private readonly root = resolve(process.env.UPLOAD_DIR ?? 'uploads');
  async find(id: string): Promise<FileInfo> {
    try {
      return JSON.parse(
        await readFile(resolve(this.root, id + '.json'), 'utf8'),
      );
    } catch (error) {
      if ((error as NodeJS.ErrnoException).code === 'ENOENT')
        throw new NotFoundException();
      throw error;
    }
  }
  async save(info: FileInfo, bytes: Buffer) {
    await mkdir(this.root, { recursive: true });
    const path = resolve(this.root, info.id + '.bin');
    await writeFile(path, bytes, { flag: 'wx' });
    try {
      await writeFile(
        resolve(this.root, info.id + '.json'),
        JSON.stringify(info),
        { flag: 'wx' },
      );
    } catch (error) {
      await unlink(path);
      throw error;
    }
    return info;
  }
  stream(id: string) {
    return createReadStream(resolve(this.root, id + '.bin'));
  }
}
@Injectable()
export class FilesService {
  constructor(private readonly repository: FilesRepository) {}
  async create(file: Upload) {
    if (!file || !file.size || file.size > 1048576)
      throw new BadRequestException('Файл должен быть не более 1 МБ');
    const mimeType = imageMime(file.buffer);
    if (file.mimetype !== mimeType)
      throw new BadRequestException('Неверный тип файла');
    return this.repository.save(
      {
        id: randomUUID(),
        name: basename(file.originalname).slice(0, 255),
        mimeType,
        size: file.size,
        createdAt: new Date().toISOString(),
      },
      file.buffer,
    );
  }
  find(id: string) {
    return this.repository.find(id);
  }
  async download(id: string) {
    const info = await this.find(id);
    return new StreamableFile(this.repository.stream(id), {
      type: info.mimeType,
      length: info.size,
      disposition: 'inline',
    });
  }
}
@ApiTags('files')
@Controller('files')
export class FilesController {
  constructor(private readonly service: FilesService) {}
  @Post()
  @ApiConsumes('multipart/form-data')
  @ApiBody({
    schema: {
      type: 'object',
      properties: { file: { type: 'string', format: 'binary' } },
      required: ['file'],
    },
  })
  @UseInterceptors(
    FileInterceptor('file', { limits: { fileSize: 1048576, files: 1 } }),
  )
  create(@UploadedFile() file: Upload) {
    return this.service.create(file);
  }
  @Get(':id') find(@Param('id', ParseUUIDPipe) id: string) {
    return this.service.find(id);
  }
  @Get(':id/download') download(@Param('id', ParseUUIDPipe) id: string) {
    return this.service.download(id);
  }
}
@Module({
  controllers: [FilesController],
  providers: [FilesService, FilesRepository],
  exports: [FilesService],
})
export class FilesModule {}

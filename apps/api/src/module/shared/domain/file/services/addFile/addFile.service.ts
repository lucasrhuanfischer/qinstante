import { Inject, Injectable } from '@nestjs/common';

import { AddFileDTO } from './addFile.dto';

import { IFileRepository, IFileRepositorySymbol } from '../../../../repositories/file.repository.interface';
import File from '../../file';
import { BuildPathService } from '../buildPath/buildPath';

import GenericErrors from '@/shared/core/logic/genericErrors';
import {
  IFileStoreService,
  IFileStoreServiceSymbol,
} from '@/shared/services/fileStore/fileStore.service.interface';

@Injectable()
export class AddFileService {
  constructor(
    @Inject(IFileRepositorySymbol)
    private readonly fileRepository: IFileRepository,
    @Inject(IFileStoreServiceSymbol)
    private readonly fileStoreService: IFileStoreService,
    private readonly buildPathService: BuildPathService,
  ) {}

  async execute(dto: AddFileDTO) {
    const file = await this.upload(dto);

    return this.save(file);
  }

  async upload(dto: AddFileDTO): Promise<File> {
    const file = File.create({
      name: dto.file.originalname,
      path: '', // will be set by makePath() method or buildPathService
      url: '', // will be set after upload
      size: dto.file.size,
      file: dto.file,
    });

    if (dto.event) {
      file.path = this.buildPathService.execute({ file, event: dto.event });
    }

    try {
      file.url = await this.fileStoreService.upload({
        fieldname: 'file',
        originalname: dto.file.originalname,
        encoding: file.file.encoding,
        mimetype: file.file.mimetype,
        buffer: file.file.buffer,
        path: file.path,
      });

      return file;
    } catch (error) {
      throw new GenericErrors.Unexpected('Erro ao salvar foto, tente novamente mais tarde');
    }
  }

  async save(file: File): Promise<File> {
    try {
      return await this.fileRepository.create(file);
    } catch (error) {
      throw new GenericErrors.Unexpected('Erro ao salvar foto, tente novamente mais tarde');
    }
  }
}

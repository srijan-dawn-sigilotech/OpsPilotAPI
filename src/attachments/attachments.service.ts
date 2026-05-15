import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { In, Repository } from 'typeorm';
import { Attachments } from './entities/attachments.entity';
import { AzureBlobService } from './azure-blob.service';
import { AttachmentsEntityType } from '@/enums/attachments-entity-type.enum';
import { UploadAttachmentsDto } from './dto/upload-attachments.dto';

@Injectable()
export class AttachmentsService {
  constructor(
    @InjectRepository(Attachments)
    private readonly attachmentsRepo: Repository<Attachments>,
    private readonly azureBlobService: AzureBlobService,
  ) {}

  async uploadFiles(files: Express.Multer.File[],
    dto: UploadAttachmentsDto): Promise<number[]> {

    const { entity, entityId, tenantId, uploadedById } = dto;
    const attachments = await Promise.all(
      files.map(async (file) => {
        const { blobPath, url } = await this.azureBlobService.uploadFile(file, tenantId);
        return this.attachmentsRepo.create({
          fileName: file.originalname,
          blobPath,
          mimeType: file.mimetype,
          size: file.size,
          tenantId,
          entity,
          entityId,
          uploadedById,
        });
      }),
    );

    const saved = await this.attachmentsRepo.save(attachments);
    return saved.map((a) => a.fileId);
  }

  async getByEntity(entity: AttachmentsEntityType, entityId: number) {
    return this.attachmentsRepo.findBy({ entity, entityId });
  }

  async getPreviewStream(fileId: number): Promise<{
    stream: NodeJS.ReadableStream; mimeType: string;
  }> {
    const file = await this.attachmentsRepo.findOneBy({ fileId });
    if (!file) {
      throw new NotFoundException('File not found');
    }

    const stream = await this.azureBlobService.getFileStream(file.blobPath);
    if (!stream) {
      throw new NotFoundException('Blob stream not available');
    }
    return { stream, mimeType: file.mimeType };
  }

  async deleteFiles(fileIds: number[]) {
    const attachments = await this.attachmentsRepo.findBy({ fileId: In(fileIds) });
    await Promise.all(attachments.map((a) =>
      this.azureBlobService.deleteFile(a.blobPath)
    ));
    return await this.attachmentsRepo.delete(fileIds);
  }

  async validateOwnership(fileIds: number[], entityId: number, tenantId: number) {
    if (!fileIds?.length) return;
    const files = await this.attachmentsRepo.findBy({ fileId: In(fileIds) });
    if (files.length !== fileIds.length) {
      throw new BadRequestException('Invalid attachment reference');
    }

    for (const file of files) {
      if (file.entityId !== entityId) {
        throw new BadRequestException(
          `Attachment ${file.fileId} belongs to another entity`,
        );
      }
    }
  }

  async findByIds(fileIds: number[]) {
    if (!fileIds.length) return [];

    return await this.attachmentsRepo.findBy({
      fileId: In(fileIds),
    });
  }
}

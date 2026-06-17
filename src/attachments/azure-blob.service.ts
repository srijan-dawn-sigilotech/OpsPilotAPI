import { Injectable } from '@nestjs/common';
import { BlobServiceClient, ContainerClient } from '@azure/storage-blob';
import { v4 as uuid } from 'uuid';

@Injectable()
export class AzureBlobService {
  private readonly containerName: string;
  private readonly blobServiceClient: BlobServiceClient;
  private readonly containerClient: ContainerClient;

  constructor() {
    this.containerName = process.env.AZURE_STORAGE_CONTAINER as string;
    this.blobServiceClient = BlobServiceClient.fromConnectionString(
      process.env.AZURE_STORAGE_CONNECTION_STRING as string,
    );

    this.containerClient = this.blobServiceClient.getContainerClient(
      this.containerName,
    );
  }

  async uploadFile(file: Express.Multer.File, tenantId: number) {
    const fileExt = file.originalname.split('.').pop();
    const blobName = `${tenantId}/${uuid()}.${fileExt}`;

    const blockBlobClient =
      this.containerClient.getBlockBlobClient(blobName);

    await blockBlobClient.uploadData(file.buffer, {
      blobHTTPHeaders: { blobContentType: file.mimetype },
    });

    return { blobPath: blobName, url: blockBlobClient.url };
  }

  async deleteFile(blobPath: string) {
    try {
      const blockBlobClient =
        this.containerClient.getBlockBlobClient(blobPath);

      const exists = await blockBlobClient.exists();
      if (!exists) return;
      await blockBlobClient.delete();

    } catch (error) {
      throw new Error(`Failed to delete blob: ${blobPath}`);
    }
  }

  async getFileStream(blobPath: string) {
    const blobClient = this.containerClient.getBlobClient(blobPath);
    const response = await blobClient.download();
    return response.readableStreamBody;
  }
}

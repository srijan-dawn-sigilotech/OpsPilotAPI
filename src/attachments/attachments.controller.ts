import { Controller, Post, Body, UploadedFiles, UseInterceptors, Get, Param, ParseIntPipe, Res, UseGuards } from '@nestjs/common';
import { FilesInterceptor } from '@nestjs/platform-express';
import { type Response } from 'express';
import { ApiConsumes, ApiBody, ApiExtraModels, getSchemaPath, ApiOperation, ApiBearerAuth } from '@nestjs/swagger';
import { UploadAttachmentsDto } from './dto/upload-attachments.dto';
import { AttachmentsService } from './attachments.service';
import { JwtAuthGuard } from '@/auth/jwt-auth.guard';

@Controller('attachments')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard)
export class AttachmentsController {
  constructor(private readonly attachmentsService: AttachmentsService) {}


  @Post('upload')
  @UseInterceptors(FilesInterceptor('files', 10))
  @ApiConsumes('multipart/form-data')
  @ApiExtraModels(UploadAttachmentsDto)
  @ApiOperation({ summary: 'Upload Attachment Files' })

  @ApiBody({ schema: { allOf: [{ $ref: getSchemaPath(UploadAttachmentsDto) },
    { required: ['files'], type: 'object', properties: { files: {
      type: 'array', items: { type: 'string', format: 'binary' }}}}]}})

  upload(@UploadedFiles() files: Express.Multer.File[],
    @Body() dto: UploadAttachmentsDto) {
    return this.attachmentsService.uploadFiles(files, dto);
  }


  @Get(':fileId/preview')
  @ApiOperation({ summary: 'Preview a Single Attachment File by fileId' })
  async preview(@Param('fileId', ParseIntPipe) fileId: number, @Res() res: Response) {
    const { stream, mimeType } = await this.attachmentsService.getPreviewStream(fileId);
    res.set({ 'Content-Type': mimeType, 'Content-Disposition': 'inline' });
    return stream.pipe(res);
  }
}

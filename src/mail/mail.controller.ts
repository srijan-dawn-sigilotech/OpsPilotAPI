import { Body, Controller, Post } from '@nestjs/common';
import { ApiOperation } from '@nestjs/swagger';
import { MailService } from './mail.service';
import { SendTempPasswordMailDto } from './dto/send-temp-password-mail.dto';
import { SendTaskActivatedMailDto } from './dto/send-task-activated-mail.dto';

@Controller('mail')
export class MailController {
  constructor(private readonly mailService: MailService) {}

  @Post('send-temp-password-mail')
  @ApiOperation({ summary: 'Automatically Called Through Password / Temporary Password API' })
  sendTempPasswordMail(@Body() dto: SendTempPasswordMailDto) {
    return this.mailService.sendTempPasswordMail(dto);
  };

  @Post('send-task-activated-mail')
  @ApiOperation({ summary: 'Automatically Called Through Task Activation API' })
  sendTaskActivatedMail(@Body() dto: SendTaskActivatedMailDto) {
    return this.mailService.sendTaskActivatedMail(dto);
  };
}

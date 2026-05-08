import { Body, Controller, Post } from '@nestjs/common';
import { MailService } from './mail.service';
import { SendTempPasswordMailDto } from './dto/send-temp-password-mail.dto';
import { ApiOperation } from '@nestjs/swagger';
import { SendTaskActivatedMailDto } from './dto/send-task-activated-mail.dto';

@Controller('mail')
export class MailController {
  constructor(private readonly mailService: MailService) {}

  @Post('send-temp-password-mail')
  @ApiOperation({ summary: 'Automatically Called Through Password / Temporary Password API' })
  sendTempPasswordMail(@Body() sendTempPasswordMailDto: SendTempPasswordMailDto) {
    return this.mailService.sendTempPasswordMail(sendTempPasswordMailDto);
  };

  @Post('send-task-activated-mail')
  @ApiOperation({ summary: 'Automatically Called Through Task Activation API' })
  sendTaskActivatedMail(@Body() sendTaskActivatedMailDto: SendTaskActivatedMailDto) {
    return this.mailService.sendTaskActivatedMail(sendTaskActivatedMailDto);
  };
}

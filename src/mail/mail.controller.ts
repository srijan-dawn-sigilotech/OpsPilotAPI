import { Body, Controller, Post } from '@nestjs/common';
import { MailService } from './mail.service';
import { SendTempPasswordMailDto } from './dto/send-temp-password-mail.dto';
import { ApiOperation } from '@nestjs/swagger';

@Controller('mail')
export class MailController {
  constructor(private readonly mailService: MailService) {}

  @Post('send-temp-password-mail')
  @ApiOperation({ summary: 'Automatically Called Through Password / Temporary Password API' })
  sendTempPasswordMail(@Body() sendTempPasswordMail: SendTempPasswordMailDto) {
    return this.mailService.sendTempPasswordMail(sendTempPasswordMail);
  };
}

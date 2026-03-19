import { Body, Controller, Post } from '@nestjs/common';
import { MailService } from './mail.service';
import { SendMailDto } from './dto/sendMail.dto';
import { SendTempPasswordMailDto } from './dto/send-temp-password-mail.dto';

@Controller('mail')
export class MailController {
  constructor(private readonly mailService: MailService) {}

  @Post('send')
  sendMail(@Body() sendMailDto: SendMailDto) {
    return this.mailService.sendMail(sendMailDto);
  };

  @Post('send-temp-password-mail')
  sendTempPasswordMail(@Body() sendTempPasswordMail: SendTempPasswordMailDto) {
    return this.mailService.sendTempPasswordMail(sendTempPasswordMail);
  };
}

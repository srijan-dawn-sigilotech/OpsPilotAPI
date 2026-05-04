import { Injectable } from '@nestjs/common';
import { MailerService } from '@nestjs-modules/mailer';
import { ConfigService } from '@nestjs/config';
import { SendTempPasswordMailDto } from './dto/send-temp-password-mail.dto';
import { SendTaskActivatedMailDto } from './dto/send-task-activated-mail.dto';

@Injectable()
export class MailService {
  constructor(
    private mailerService: MailerService,
    private configService: ConfigService,
  ) {}

  async sendTempPasswordMail(sendTempPasswordMailDto: SendTempPasswordMailDto) {
    const mailFrom = this.configService.get('EMAIL_AUTH_USER');
    return this.mailerService.sendMail({
      from: `${sendTempPasswordMailDto.companyName} <${mailFrom}>`,
      to: sendTempPasswordMailDto.mailTo,
      subject: 'Temporary Password',
      template: 'temporary-password',
      context: {
        username: sendTempPasswordMailDto.username,
        companyName: sendTempPasswordMailDto.companyName,
        mailTo: sendTempPasswordMailDto.mailTo,
        tempPassword: sendTempPasswordMailDto.tempPassword,
        loginUrl: 'http://localhost:3000',
        supportUrl: 'http://localhost:3000/support'
      },
    });
  }

  async sendTaskActivatedMail(sendTaskActivatedMailDto: SendTaskActivatedMailDto) {
    const mailFrom = this.configService.get('EMAIL_AUTH_USER');
    return this.mailerService.sendMail({
      from: `${sendTaskActivatedMailDto.companyName} <${mailFrom}>`,
      to: sendTaskActivatedMailDto.mailTo,
      subject: `Task Activated: ${sendTaskActivatedMailDto.taskName}`,
      template: 'task-activated',
      context: {
        operatorName: sendTaskActivatedMailDto.operatorName,
        companyName: sendTaskActivatedMailDto.companyName,
        runbookName: sendTaskActivatedMailDto.runbookName,
        stageName: sendTaskActivatedMailDto.stageName,
        taskName: sendTaskActivatedMailDto.taskName,
        loginUrl: 'http://localhost:3000',
        supportUrl: 'http://localhost:3000/support',
      },
    });
  }
}

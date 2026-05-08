import { Injectable, InternalServerErrorException, Logger } from '@nestjs/common';
import { MailerService } from '@nestjs-modules/mailer';
import { ConfigService } from '@nestjs/config';
import { SendTempPasswordMailDto } from './dto/send-temp-password-mail.dto';
import { SendTaskActivatedMailDto } from './dto/send-task-activated-mail.dto';

@Injectable()
export class MailService {
  private readonly logger = new Logger(MailService.name);
  private readonly mailFrom: string;
  private readonly appUrl: string;
  private readonly supportUrl: string;

  constructor(
    private readonly mailerService: MailerService,
    private readonly configService: ConfigService,
  ) {
    this.mailFrom = this.configService.getOrThrow<string>('MAIL_FROM');
    this.appUrl = this.configService.getOrThrow<string>('APP_URL');
    this.supportUrl = this.configService.getOrThrow<string>('SUPPORT_URL');
  }

  async sendTempPasswordMail(dto: SendTempPasswordMailDto) {
    await this.sendMail({ to: dto.mailTo,
      from: `${dto.companyName} <${this.mailFrom}>`,
      subject: 'Temporary Password',
      template: 'temporary-password',

      context: {
        username: dto.username,
        companyName: dto.companyName,
        mailTo: dto.mailTo,
        tempPassword: dto.tempPassword,
        loginUrl: this.appUrl,
        supportUrl: this.supportUrl,
      },
    });
  }

  async sendTaskActivatedMail(dto: SendTaskActivatedMailDto) {
    await this.sendMail({ to: dto.mailTo,
      from: `${dto.companyName} <${this.mailFrom}>`,
      subject: `Task Activated: ${dto.taskName}`,
      template: 'task-activated',

      context: {
        operatorName: dto.operatorName,
        companyName: dto.companyName,
        runbookName: dto.runbookName,
        stageName: dto.stageName,
        taskName: dto.taskName,
        loginUrl: this.appUrl,
        supportUrl: this.supportUrl,
      },
    });
  }

  private async sendMail(payload: {
    to: string;
    from: string;
    subject: string;
    template: string;
    context: Record<string, unknown>;
  }) {
    try {
      await this.mailerService.sendMail({
        from: payload.from ?? this.mailFrom,
        to: payload.to,
        subject: payload.subject,
        template: payload.template,
        context: payload.context,
      });

      this.logger.log(
        `Mail sent | template=${payload.template} | to=${payload.to}`,
      );
    } catch (error) {
      this.logger.error(
        `Mail failed | template=${payload.template} | to=${payload.to}`,
        (error as Error).stack,
      );
      throw new InternalServerErrorException('Failed to send email');
    }
  }
}

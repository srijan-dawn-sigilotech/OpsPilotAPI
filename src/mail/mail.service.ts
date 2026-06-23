import { Injectable, InternalServerErrorException, Logger } from '@nestjs/common';
import { MailerService } from '@nestjs-modules/mailer';
import { ConfigService } from '@nestjs/config';
import { SendTempPasswordMailDto } from './dto/send-temp-password-mail.dto';
import { SendTaskActivatedMailDto } from './dto/send-task-activated-mail.dto';
import { SendGateActivatedMailDto } from './dto/send-gate-activated-mail.dto';
import { SendTaskExecutionMailDto } from './dto/send-task-execution-mail.dto';
import { SendGateExecutionMailDto } from './dto/send-gate-execution-mail.dto';
import { SendCompanyAccountCreatedMailDto } from './dto/send-company-created.dto';
import { PasswordChangedEmailDto } from './dto/send-password-changed.dto';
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
    this.mailFrom = this.configService.getOrThrow('MAIL_FROM');
    this.appUrl = this.configService.getOrThrow('APP_URL');
    this.supportUrl = this.configService.getOrThrow('SUPPORT_URL');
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
        adminEmail: dto.adminEmail,
        role: dto.role,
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

  async sendGateActivatedMail(dto: SendGateActivatedMailDto) {
  await this.sendMail({
    to: dto.mailTo,
    from: `${dto.companyName} <${this.mailFrom}>`,
    subject: `Gate Activated: ${dto.gateName}`,
    template: 'gate-activated',
    context: {
      operatorName: dto.operatorName,
      companyName: dto.companyName,
      runbookName: dto.runbookName,
      stageName: dto.stageName,
      gateName: dto.gateName,
      loginUrl: this.appUrl,
      supportUrl: this.supportUrl,
    },
  });
}

async sendTaskExecutionMail(dto: SendTaskExecutionMailDto) {
  await this.sendMail({
    to: dto.mailTo,
    from: `${dto.companyName} <${this.mailFrom}>`,
    subject: `Task Executed: ${dto.taskName}`,   
    template: 'task-executed',                  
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

async sendGateExecutionMail(dto: SendGateExecutionMailDto) {
  await this.sendMail({
    to: dto.mailTo,
    from: `${dto.companyName} <${this.mailFrom}>`,
    subject: `Gate Executed: ${dto.gateName}`,  
    template: 'gate-executed',                
    context: {
      operatorName: dto.operatorName,
      companyName: dto.companyName,
      runbookName: dto.runbookName,
      stageName: dto.stageName,
      gateName: dto.gateName,
      loginUrl: this.appUrl,
      supportUrl: this.supportUrl,
    },
  });
}

async SendCompanyAccountCreatedMail(dto:SendCompanyAccountCreatedMailDto) {
   await this.sendMail({
    to: dto.mailTo,
    from: `${dto.companyName} <${this.mailFrom}>`,
    subject: 'Your Riyaso account is ready',   
    template: 'company-created',      

    context: {
      operatorName: dto.operatorName,       
      companyName: dto.companyName,          
      adminEmail: dto.adminEmail,          
      riyasoUrl: dto.riyasoUrl,          
    },
  });
}

async PasswordChangedEmail (dto:PasswordChangedEmailDto) {
  await this.sendMail({
    to: dto.recipientEmail,
    from: `Riyaso <${this.mailFrom}>`,
    subject: 'Your Riyaso password has been changed',
    template: 'password-changed',
    context: {
      operatorName: dto.operatorName,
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

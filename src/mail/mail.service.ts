import { Injectable, Logger } from '@nestjs/common';
import { MailerService } from '@nestjs-modules/mailer';
import { ConfigService } from '@nestjs/config';
import { TempPasswordDto } from './dto/temp-password.dto';
import { TaskSimulationDto } from './dto/task-simulation.dto';
import { GateSimulationDto } from './dto/gate-simulation.dto';
import { TaskExecutionDto } from './dto/task-execution.dto';
import { GateExecutionDto } from './dto/gate-execution.dto';
import { CompanyCreatedDto } from './dto/company-created.dto';
import { PasswordChangedDto } from './dto/password-changed.dto';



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



  async sendCompanyAccountCreatedMail(dto: CompanyCreatedDto) {
    await this.sendMail({
      to: dto.mailTo,
      from: `${dto.companyName} <${this.mailFrom}>`,
      subject: 'Your Riyaso account is ready',
      template: 'company-created',
      context: {
        operatorName: dto.operatorName,
        companyName: dto.companyName,
        adminEmail: dto.adminEmail,
        loginUrl: this.appUrl,
      },
    });
  }



  async sendPasswordChangedMail(dto: PasswordChangedDto) {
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



  async sendTempPasswordMail(dto: TempPasswordDto) {
    await this.sendMail({
      to: dto.mailTo,
      from: `${dto.companyName} <${this.mailFrom}>`,
      subject: 'Temporary Password',
      template: 'temp-password',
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



  async sendTaskSimulationMail(dto: TaskSimulationDto) {
    await this.sendMail({
      to: dto.mailTo,
      from: `${dto.companyName} <${this.mailFrom}>`,
      subject: `Task Simulation: ${dto.taskName}`,
      template: 'task-simulation',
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



  async sendGateSimulationMail(dto: GateSimulationDto) {
    await this.sendMail({
      to: dto.mailTo,
      from: `${dto.companyName} <${this.mailFrom}>`,
      subject: `Gate Simulation: ${dto.gateName}`,
      template: 'gate-simulation',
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



  async sendTaskExecutionMail(dto: TaskExecutionDto) {
    await this.sendMail({
      to: dto.mailTo,
      from: `${dto.companyName} <${this.mailFrom}>`,
      subject: `Task Execution: ${dto.taskName}`,
      template: 'task-execution',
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



  async sendGateExecutionMail(dto: GateExecutionDto) {
    await this.sendMail({
      to: dto.mailTo,
      from: `${dto.companyName} <${this.mailFrom}>`,
      subject: `Gate Execution: ${dto.gateName}`,
      template: 'gate-execution',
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
    }
  }
}

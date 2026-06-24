import { Twilio } from 'twilio';
import { ConfigService } from '@nestjs/config';
import { Injectable, Logger } from '@nestjs/common';
import { SendTaskActivatedSmsDto } from './dto/send-task-activated-sms.dto';
import { SendTempPasswordSmsDto } from './dto/send-temp-password-sms.dto';

@Injectable()
export class MessagesService {
  private readonly logger = new Logger(MessagesService.name);
  private readonly client: Twilio;
  private readonly twilioPhoneNumber: string;
  private readonly appUrl: string;


  constructor(
    private readonly configService: ConfigService,
  ) {
    this.client = new Twilio(
      this.configService.getOrThrow('TWILIO_ACCOUNT_SID'),
      this.configService.getOrThrow('TWILIO_AUTH_TOKEN'),
    );

    this.twilioPhoneNumber =
      this.configService.getOrThrow('TWILIO_PHONE_NUMBER');
    this.appUrl = this.configService.getOrThrow('APP_URL');
  }



  async sendTempPasswordSms(dto: SendTempPasswordSmsDto) {
    const message =
    `Hi ${dto.username},
    Welcome to Riyaso!

    Email: ${dto.email}
    Temporary Password: ${dto.tempPassword}
    Login: ${this.appUrl}

    Please change your password after your first login.
    The ${dto.companyName} Team`;
    await this.sendSms({to: dto.phoneNumber, message});
  }



  async sendTaskSimulationSms(dto: SendTaskActivatedSmsDto) {
    const message =
    `Hi ${dto.operatorName},
    A task has been assigned to you for simulation.

    Task: ${dto.taskName}
    Runbook: ${dto.runbookName}
    Stage: ${dto.stageName}

    Open Dashboard: ${this.appUrl}`;
    await this.sendSms({to: dto.phoneNumber, message});
  }



  async sendGateSimulationSms(dto: SendTaskActivatedSmsDto) {
    const message =
    `Hi ${dto.operatorName},
    A decision gate has been assigned to you for simulation.

    Gate: ${dto.taskName}
    Runbook: ${dto.runbookName}
    Stage: ${dto.stageName}

    Open Dashboard: ${this.appUrl}`;
    await this.sendSms({to: dto.phoneNumber, message});
  }



  async sendTaskExecutionSms(dto: SendTaskActivatedSmsDto) {
    const message =
    `Hi ${dto.operatorName},
    A task has been assigned to you for execution.

    Task: ${dto.taskName}
    Runbook: ${dto.runbookName}
    Stage: ${dto.stageName}

    Open Dashboard: ${this.appUrl}`;
    await this.sendSms({to: dto.phoneNumber, message});
  }



  async sendGateExecutionSms(dto: SendTaskActivatedSmsDto) {
    const message =
    `Hi ${dto.operatorName},
    A decision gate has been assigned to you for execution.

    Gate: ${dto.taskName}
    Runbook: ${dto.runbookName}
    Stage: ${dto.stageName}

    Open Dashboard: ${this.appUrl}`;
    await this.sendSms({to: dto.phoneNumber, message});
  }



  private async sendSms(payload: {
    to: string;
    message: string;
  }) {
    try {
      const response =
        await this.client.messages.create({
          to: payload.to,
          body: payload.message,
          from: this.twilioPhoneNumber,
        });

      this.logger.log(
        `SMS sent | to=${payload.to} | sid=${response.sid}`,
      );
    } catch (error) {
      this.logger.error(
        `SMS failed | to=${payload.to}`,
        (error as Error).stack,
      );
    }
  }
}

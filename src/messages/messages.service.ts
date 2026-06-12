import { Twilio } from 'twilio';
import { ConfigService } from '@nestjs/config';
import { Injectable, InternalServerErrorException, Logger } from '@nestjs/common';
import { SendTaskActivatedSmsDto } from './dto/send-task-activated-sms.dto';
import { SendTempPasswordSmsDto } from './dto/send-temp-password-sms.dto';


@Injectable()
export class MessagesService {
  private readonly logger = new Logger(MessagesService.name);
  private readonly client: Twilio;
  private readonly messagingServiceSid: string;
  private readonly appUrl: string;


  constructor(
    private readonly configService: ConfigService,
  ) {
    this.client = new Twilio(
      this.configService.getOrThrow('TWILIO_ACCOUNT_SID'),
      this.configService.getOrThrow('TWILIO_AUTH_TOKEN'),
    );

    this.messagingServiceSid =
      this.configService.getOrThrow(
        'TWILIO_MESSAGING_SERVICE_SID',
      );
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

    await this.sendSms({
      to: dto.phoneNumber,
      message,
    });
  }



  async sendTaskActivatedSms(dto: SendTaskActivatedSmsDto) {
    const message =
    `Hi ${dto.operatorName},

    Your Task has been Activated.

    Task: ${dto.taskName}
    Runbook: ${dto.runbookName}
    Stage: ${dto.stageName}

    Open Dashboard: ${this.appUrl}`;

    await this.sendSms({
      to: dto.phoneNumber,
      message,
    });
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
          messagingServiceSid:
            this.messagingServiceSid,
        });

      this.logger.log(
        `SMS sent | to=${payload.to} | sid=${response.sid}`,
      );
    } catch (error) {
      this.logger.error(
        `SMS failed | to=${payload.to}`,
        (error as Error).stack,
      );

      throw new InternalServerErrorException('Failed to send SMS');
    }
  }
}

import { Body, Controller, Post } from '@nestjs/common';
import { ApiOperation } from '@nestjs/swagger';
import { MessagesService } from './messages.service';
import { SendTaskActivatedSmsDto } from './dto/send-task-activated-sms.dto';
import { SendTempPasswordSmsDto } from './dto/send-temp-password-sms.dto';

@Controller('messages')
export class MessagesController {
  constructor(private readonly messagesService: MessagesService) {}

  @Post('temp-password')
  @ApiOperation({ summary: 'Automatically Called Through Password / Temporary Password API' })
  async sendTempPassword(@Body() dto: SendTempPasswordSmsDto) {
    return this.messagesService.sendTempPasswordSms(dto);
  }

  @Post('task-activated')
  @ApiOperation({ summary: 'Automatically Called Through Task Activation API' })
  async sendTaskActivated(@Body() dto: SendTaskActivatedSmsDto) {
    return this.messagesService.sendTaskActivatedSms(dto);
  }
}

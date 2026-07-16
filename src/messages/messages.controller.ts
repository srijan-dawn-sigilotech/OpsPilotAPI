import { Body, Controller, Post, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation } from '@nestjs/swagger';
import { MessagesService } from './messages.service';
import { SendTaskActivatedSmsDto } from './dto/send-task-activated-sms.dto';
import { SendTempPasswordSmsDto } from './dto/send-temp-password-sms.dto';
import { JwtAuthGuard } from '@/auth/jwt-auth.guard';

@ApiBearerAuth()
@UseGuards(JwtAuthGuard)
@Controller('messages')
export class MessagesController {
  constructor(private readonly messagesService: MessagesService) {}

  @Post('temp-password')
  @ApiOperation({ summary: 'Automatically Called Through Password / Temporary Password API' })
  sendTempPasswordSms(@Body() dto: SendTempPasswordSmsDto) {
    return this.messagesService.sendTempPasswordSms(dto);
  }

  @Post('task-activated')
  @ApiOperation({ summary: 'Automatically Called Through Task Activation API' })
  sendTaskSimulationSms(@Body() dto: SendTaskActivatedSmsDto) {
    return this.messagesService.sendTaskSimulationSms(dto);
  }
}

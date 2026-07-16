import { Body, Controller, Post, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation } from '@nestjs/swagger';
import { MailService } from './mail.service';
import { TempPasswordDto } from './dto/temp-password.dto';
import { TaskSimulationDto } from './dto/task-simulation.dto';
import { JwtAuthGuard } from '@/auth/jwt-auth.guard';

@ApiBearerAuth()
@UseGuards(JwtAuthGuard)
@Controller('mail')
export class MailController {
  constructor(private readonly mailService: MailService) {}

  @Post('send-temp-password-mail')
  @ApiOperation({ summary: 'Automatically Called Through Password / Temporary Password API' })
  sendTempPasswordMail(@Body() dto: TempPasswordDto) {
    return this.mailService.sendTempPasswordMail(dto);
  };

  @Post('send-task-activated-mail')
  @ApiOperation({ summary: 'Automatically Called Through Task Activation API' })
  sendTaskSimulationMail(@Body() dto: TaskSimulationDto) {
    return this.mailService.sendTaskSimulationMail(dto);
  };
}

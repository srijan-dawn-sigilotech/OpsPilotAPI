import { Controller, Req, Post, Query, Body, UseGuards } from '@nestjs/common';
import { PasswordService } from './password.service';
import { ResetPasswordDto } from './dto/reset-password.dto';
import { ApiBearerAuth, ApiOperation } from '@nestjs/swagger';
import { JwtAuthGuard } from '@/auth/jwt-auth.guard';

@Controller('password')
export class PasswordController {
  constructor(private readonly passwordService: PasswordService) {}

  @Post('temporary-password')
  @ApiOperation({ summary: 'Generate a new Temporary (Forgot) Password' })
  generateTempPassword(@Query('email') email: string) {
    return this.passwordService.generateTemporaryPassword(email);
  }

  @ApiBearerAuth()
  @Post('reset-password')
  @UseGuards(JwtAuthGuard)
  @ApiOperation({ summary: 'Reset Password' })
  resetPassword(@Req() req: any, @Body() resetPasswordDto: ResetPasswordDto) {
    const userId = req.user.userId;
    return this.passwordService.resetPassword(userId, resetPasswordDto);
  }
}
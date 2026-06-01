import { Controller, Post, Body, UseGuards } from '@nestjs/common';
import { PasswordService } from './password.service';
import { ResetPasswordDto } from './dto/reset-password.dto';
import { ApiBearerAuth, ApiBody, ApiOperation } from '@nestjs/swagger';
import { JwtAuthGuard } from '@/auth/jwt-auth.guard';
import { CurrentUser } from '@/auth/current-user.decorator';

@Controller('password')
export class PasswordController {
  constructor(private readonly passwordService: PasswordService) {}

  @Post('temporary-password')
  @ApiOperation({ summary: 'Generate a new Temporary (Forgot) Password' })
  @ApiBody({ schema: { example: { email: 'user@example.com' }}})
  generateTempPassword(@Body('email') email: string) {
    return this.passwordService.generateTemporaryPassword(email);
  }

  @ApiBearerAuth()
  @Post('reset-password')
  @UseGuards(JwtAuthGuard)
  @ApiOperation({ summary: 'Reset Password' })
  resetPassword(@CurrentUser() userId: number, @Body() resetPasswordDto: ResetPasswordDto) {
    return this.passwordService.resetPassword(userId, resetPasswordDto);
  }
}

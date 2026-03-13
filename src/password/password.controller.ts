import { Controller, Post, Param, Body } from '@nestjs/common';
import { PasswordService } from './password.service';
import { ResetPasswordDto } from './dto/reset-password.dto';
import { ApiOperation } from '@nestjs/swagger';

@Controller('password')
export class PasswordController {
  constructor(private readonly passwordService: PasswordService) {}

  @Post('temporary-password/:id')
  @ApiOperation({ summary: 'Generate a new Temporary Password' })
  generateTempPassword(@Param('id') id: number) {
    return this.passwordService.generateTemporaryPassword(id);
  }

  @Post('reset-password/:id')
  @ApiOperation({ summary: 'Reset Password' })
  resetPassword(@Param('id') id: number,
    @Body() resetPasswordDto: ResetPasswordDto) {
    return this.passwordService.resetPassword(id, resetPasswordDto);
  }
}
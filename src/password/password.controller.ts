import { Controller, Post, Param, Body } from '@nestjs/common';
import { PasswordService } from './password.service';
import { ResetPasswordDto } from './dto/reset-password.dto';

@Controller('api/password')
export class PasswordController {

  constructor(private readonly passwordService: PasswordService) {}

  @Post('temporary-password/:id')
  generateTempPassword(@Param('id') id: number) {
    return this.passwordService.generateTemporaryPassword(id);
  }

  @Post('reset-password/:id')
  resetPassword(@Param('id') id: number,
    @Body() resetPasswordDto: ResetPasswordDto) {
    return this.passwordService.resetPassword(id, resetPasswordDto);
  }
}
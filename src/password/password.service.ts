import {
  Injectable,
  NotFoundException,
  BadRequestException,
  UnauthorizedException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { User } from '@/users/entities/user.entity';
import { ResetPasswordDto } from './dto/reset-password.dto';
import * as crypto from 'crypto';
import * as bcrypt from 'bcrypt';
import { MailService } from '@/mail/mail.service';

@Injectable()
export class PasswordService {
  constructor(
    @InjectRepository(User)
    private userRepo: Repository<User>,
    private mailService: MailService,
  ) {}

  async generateTemporaryPassword(userId: number) {
    const user = await this.userRepo.findOne({
      where: { userId }, relations: ['company']});
    if (!user) {
      throw new NotFoundException('User not found');
    }

    const tempPassword = crypto.randomBytes(4).toString('hex');
    // Generate Temporary Password Using Crypto & then hash it
    const hashedPassword = await bcrypt.hash(tempPassword, 10);
    user.password = hashedPassword;
    user.isTempPass = true;         // flag

    await this.userRepo.update(userId, {
      password: hashedPassword,
      isTempPass: true,
    });

    // send temp pass through mail
    const payload = {
      mailTo: user.email,
      tempPassword: tempPassword,
      username: user.username,
      companyName: user.company.companyName
    };

    await this.mailService.sendTempPasswordMail(payload);
    return {
      message: 'Temporary password generated and emailed',
      payload
    };
  }

  async resetPassword(userId: number, resetPasswordDto: ResetPasswordDto) {
    const { oldPassword, newPassword, retypePassword } = resetPasswordDto;

    // 1. Find user by ID from token
    const user = await this.userRepo.findOne({ where: { userId } });
    if (!user) {
      throw new NotFoundException('User not found');
    }

    // 2. Security Check: Compare the old (temporary) password
    const isMatch = await bcrypt.compare(oldPassword, user.password);
    if (!isMatch) {
      throw new UnauthorizedException('Temporary password incorrect');
    }
    if (newPassword !== retypePassword) {
      throw new BadRequestException('Passwords do not match');
    }

    // 3. Update and save
    user.password = await bcrypt.hash(newPassword, 10);
    user.isTempPass = false;
    await this.userRepo.save(user);
    return { message: 'Password reset successful' };
  }
}
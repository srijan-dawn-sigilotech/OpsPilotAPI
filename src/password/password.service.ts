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
    const hashedPassword = await bcrypt.hash(
      tempPassword + process.env.PEPPER, 
      Number(process.env.SALT_ROUNDS));
    user.password = hashedPassword;
    user.isTempPass = true;

    await this.userRepo.update(userId, {
      password: hashedPassword,
      isTempPass: true,
    });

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
    const user = await this.userRepo.findOne({ where: { userId } });
    if (!user) {
      throw new NotFoundException('User not found');
    }

    const isMatch = await bcrypt.compare(
      oldPassword + process.env.PEPPER, user.password);
    if (!isMatch) {
      throw new UnauthorizedException('Temporary password incorrect');
    }
    if (newPassword !== retypePassword) {
      throw new BadRequestException('Passwords do not match');
    }

    user.password = await bcrypt.hash(
      newPassword + process.env.PEPPER, 
      Number(process.env.SALT_ROUNDS));
    user.isTempPass = false;
    await this.userRepo.save(user);
    return { message: 'Password reset successful' };
  }
}
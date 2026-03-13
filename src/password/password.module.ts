import { Module } from '@nestjs/common';
import { PasswordController } from './password.controller';
import { PasswordService } from './password.service';
import { TypeOrmModule } from '@nestjs/typeorm';
import { User } from '@/users/entities/user.entity';
import { MailModule } from '@/mail/mail.module';
import { MailService } from '@/mail/mail.service';

@Module({
  imports: [
    TypeOrmModule.forFeature([User]),
    MailModule,
  ],
  controllers: [PasswordController],
  providers: [PasswordService, MailService],
})
export class PasswordModule {}
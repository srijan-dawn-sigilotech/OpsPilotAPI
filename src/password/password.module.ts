import { Module } from '@nestjs/common';
import { PasswordController } from './password.controller';
import { PasswordService } from './password.service';
import { TypeOrmModule } from '@nestjs/typeorm';
import { User } from '@/users/entities/user.entity';
import { MailModule } from '@/mail/mail.module';
import { MessagesModule } from '@/messages/messages.module';

@Module({
  imports: [MailModule, MessagesModule,
    TypeOrmModule.forFeature([User])],
  controllers: [PasswordController],
  providers: [PasswordService],
  exports: [PasswordService],
})
export class PasswordModule {}

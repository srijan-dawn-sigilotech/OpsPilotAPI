import { Module } from '@nestjs/common';
import { MailService } from './mail.service';
import { MailController } from './mail.controller';
import { MailerModule } from '@nestjs-modules/mailer';
import mailConfig from '../config/mail.config';

@Module({
  imports: [
    MailerModule.forRootAsync({
      inject: [mailConfig.KEY],
      useFactory: (mailConfig) => mailConfig,
  })],
  controllers: [MailController],
  providers: [MailService],
  exports: [MailService],
})
export class MailModule {}
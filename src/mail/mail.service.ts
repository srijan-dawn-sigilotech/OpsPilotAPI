import { Injectable } from '@nestjs/common';
import { MailerService } from '@nestjs-modules/mailer';
import { ConfigService } from '@nestjs/config';
import { SendMailDto } from './dto/sendMail.dto';
import { SendTempPasswordMailDto } from './dto/send-temp-password-mail.dto';

@Injectable()
export class MailService {
    constructor(
        private mailerService: MailerService,
        private configService: ConfigService,
    ) {}

    async sendMail(body: SendMailDto) {
        return this.mailerService.sendMail(body);
    };

    async sendTempPasswordMail(sendTempPasswordMail: SendTempPasswordMailDto) {
        const mailFrom = this.configService.get('EMAIL_AUTH_USER');
        return this.mailerService.sendMail({
            from: `${sendTempPasswordMail.companyName} <${mailFrom}>`,
            to: sendTempPasswordMail.mailTo,
            subject: 'Temporary Password',
            template: 'temporary-password',
            context: {
                username: sendTempPasswordMail.username,
                companyName: sendTempPasswordMail.companyName,
                mailTo: sendTempPasswordMail.mailTo,
                tempPassword: sendTempPasswordMail.tempPassword,
                loginUrl: 'http://localhost:3000',
                supportUrl: 'http://localhost:3000/support'
            },
        });
    };
}

import { HandlebarsAdapter } from '@nestjs-modules/mailer/adapters/handlebars.adapter';
import { registerAs } from '@nestjs/config';
import * as path from 'path';

export default registerAs('mail', () => ({
  transport: {
    host: process.env.MAIL_HOST,
    port: parseInt(process.env.MAIL_PORT!),
    secure: false,
    auth: { user: 'apikey',
      pass: process.env.SENDGRID_API_KEY,
  }},

  defaults: { from: process.env.MAIL_FROM },
  template: {
    dir: path.join(__dirname, 'templates'),
    adapter: new HandlebarsAdapter(),
    options: { strict: true },
}}));
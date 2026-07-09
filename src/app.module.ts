import 'multer';
import { Module } from '@nestjs/common';
import { AppController } from './app.controller';
import { AppService } from './app.service';
import { TypeOrmModule } from '@nestjs/typeorm';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { ScheduleModule } from '@nestjs/schedule';
import { AuthModule } from './auth/auth.module';
import { RunbookModule } from './runbook/runbook.module';
import { ActivityLogModule } from './activity-log/activity-log.module';
import { MailModule } from './mail/mail.module';
import { PasswordModule } from './password/password.module';
import { UsersModule } from './users/users.module';
import { StageModule } from './stage/stage.module';
import { TaskModule } from './task/task.module';
import { GateModule } from './gate/gate.module';
import { SimulationModule } from './simulation/simulation.module';
import { ExecutionModule } from './execution/execution.module';
import { AttachmentsModule } from './attachments/attachments.module';
import { NotificationsModule } from './notifications/notifications.module';
import { AiModule } from './ai/ai.module';
import { MessagesModule } from './messages/messages.module';


@Module({
  imports: [
    ScheduleModule.forRoot(),
    ConfigModule.forRoot({
      isGlobal: true,
      envFilePath: ['.env'],
    }),

    TypeOrmModule.forRootAsync({
      imports: [ConfigModule],
      inject: [ConfigService],
      useFactory: (configService: ConfigService) => ({
        type: 'postgres',
        host: configService.get('POSTGRES_HOST'),
        port: configService.get('POSTGRES_PORT'),
        username: configService.get('POSTGRES_USERNAME'),
        password: configService.get('POSTGRES_PASSWORD'),
        database: configService.get('POSTGRES_DATABASE'),
        synchronize: false,
        entities: ['dist/**/*.entity.js'],
        migrations: ['dist/migrations/**/*.js'],
        subscribers: ['dist/subscriber/**/*.js'],
        ssl: configService.get('ENVIRONMENT') !== 'development',
    })}),

    AuthModule,
    ActivityLogModule,
    MailModule,
    PasswordModule,
    UsersModule,
    RunbookModule,
    StageModule,
    TaskModule,
    GateModule,
    SimulationModule,
    ExecutionModule,
    AttachmentsModule,
    NotificationsModule,
    AiModule,
    MessagesModule,
  ],

  controllers: [AppController],
  providers: [AppService],
})
export class AppModule {}

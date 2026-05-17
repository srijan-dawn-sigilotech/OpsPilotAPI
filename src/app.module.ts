import 'multer';
import { Module } from '@nestjs/common';
import { AppController } from './app.controller';
import { AppService } from './app.service';
import { TypeOrmModule } from '@nestjs/typeorm';
import { ConfigModule } from '@nestjs/config';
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
import { validationSchema } from './config/env.validation';
import databaseConfig from './config/database.config';
import mailConfig from './config/mail.config';
import { WorkerModule } from './activity-log/worker/worker.module';



@Module({
  imports: [
    ScheduleModule.forRoot(),
    ConfigModule.forRoot({
      isGlobal: true,
      envFilePath: ['.env'],
      validationSchema,
      load: [databaseConfig, mailConfig],
    }),

    TypeOrmModule.forRootAsync({
      imports: [ConfigModule],
      inject: [databaseConfig.KEY],
      useFactory: (dbConfig) => dbConfig,
    }),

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
    WorkerModule,
  ],

  controllers: [AppController],
  providers: [AppService]
})

export class AppModule {}

import { Module } from '@nestjs/common';
import { AiService } from './ai.service';
import { AiController } from './ai.controller';
import { Runbook } from '@/runbook/entities/runbook.entity';
import { TypeOrmModule } from '@nestjs/typeorm';
import { GoogleGenAI } from '@google/genai';
import { RunbookGenerator } from './runbook-generator.service';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { ActivityLogModule } from '@/activity-log/activity-log.module';

@Module({
  imports: [ConfigModule, ActivityLogModule,
    TypeOrmModule.forFeature([Runbook]),
  ],
  controllers: [AiController],
  providers: [
    AiService, RunbookGenerator, {
      provide: GoogleGenAI,
      inject: [ConfigService],
      useFactory: (configService: ConfigService) =>
        new GoogleGenAI({
          apiKey: configService.getOrThrow('GEMINI_API_KEY')
        }),
  }],
  exports: [AiService],
})
export class AiModule {}

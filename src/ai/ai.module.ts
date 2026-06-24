import { Module } from '@nestjs/common';
import { AiService } from './ai.service';
import { AiController } from './ai.controller';
import { Runbook } from '@/runbook/entities/runbook.entity';
import { TypeOrmModule } from '@nestjs/typeorm';
import { RunbookGenerator } from './runbook-generator.service';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { ActivityLogModule } from '@/activity-log/activity-log.module';
import { OpenAI } from 'openai';
import { AiUsageService } from './ai-usage.service';
import { RedisModule } from './redis.module';


@Module({
  imports: [
    RedisModule, ConfigModule, ActivityLogModule,
    TypeOrmModule.forFeature([Runbook]),
  ],
  controllers: [AiController],
  providers: [
    AiService, AiUsageService, RunbookGenerator, {
      provide: 'AZURE_OPENAI_CLIENT',
      inject: [ConfigService],
      useFactory: (configService: ConfigService) => {
        return new OpenAI({
          apiKey: configService.getOrThrow('AZURE_OPENAI_API_KEY'),
          baseURL: configService.getOrThrow('AZURE_OPENAI_ENDPOINT'),
        });
  }}],
  exports: [AiService],
})
export class AiModule {}

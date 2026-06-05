import { Module } from '@nestjs/common';
import { AiService } from './ai.service';
import { AiController } from './ai.controller';
import { Runbook } from '@/runbook/entities/runbook.entity';
import { TypeOrmModule } from '@nestjs/typeorm';

@Module({
  imports: [TypeOrmModule.forFeature([Runbook])],
  controllers: [AiController],
  providers: [AiService],
})
export class AiModule {}

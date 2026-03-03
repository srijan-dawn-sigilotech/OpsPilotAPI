import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Runbook } from './entities/runbook.entity';
import { RunbookService } from './runbook.service';
import { RunbookController } from './runbook.controller';

@Module({
  imports: [TypeOrmModule.forFeature([Runbook])],
  controllers: [RunbookController],
  providers: [RunbookService],
})
export class RunbookModule {}

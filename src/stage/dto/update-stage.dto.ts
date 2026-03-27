import { PartialType } from '@nestjs/swagger';
import { CreateStageDto } from './create-stage.dto';
import { IsEnum, IsOptional } from 'class-validator';
import { StageStatusEnum } from '@/enums/stage-status.enum';

export class UpdateStageDto extends PartialType(CreateStageDto) {
    @IsOptional()
    @IsEnum(StageStatusEnum)
    stageStatus?: StageStatusEnum;
}
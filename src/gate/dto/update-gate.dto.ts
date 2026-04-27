import { ApiProperty, PartialType } from '@nestjs/swagger';
import { CreateGateDto } from './create-gate.dto';
import { IsEnum, IsOptional } from 'class-validator';
import { GateStatus } from '@/enums/gate-status.enum';
import { Transform } from 'class-transformer';

export class UpdateGateDto extends PartialType(CreateGateDto) {
    @IsOptional()
    @ApiProperty({ enum: GateStatus, 
        example: GateStatus.APPROVED })
    @Transform(({ value }) => value?.toUpperCase())
    @IsEnum(GateStatus)
    gateStatus?: GateStatus;
}

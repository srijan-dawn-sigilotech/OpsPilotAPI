import { ApiProperty } from '@nestjs/swagger';
import { IsEnum, IsNumber } from 'class-validator';
import { GateStatus } from '@/enums/gate-status.enum';
import { Transform } from 'class-transformer';

export class CompleteGateDto {
    @IsNumber()
    gateId: number;

    @ApiProperty({ enum: GateStatus, 
        example: GateStatus.APPROVED })
    @Transform(({ value }) => value?.toUpperCase())
    @IsEnum(GateStatus)
    status: GateStatus;
}
import { ApiProperty } from '@nestjs/swagger';
import { IsEnum, IsNumber } from 'class-validator';
import { GateSimStatus } from '@/enums/simulation-status.enum';
import { Transform } from 'class-transformer';

export class GateSimulationDto {
    @ApiProperty()
    @IsNumber()
    gateId: number;

    @ApiProperty({ enum: GateSimStatus, 
        example: GateSimStatus.APPROVE })
    @Transform(({ value }) => value?.toUpperCase())
    @IsEnum(GateSimStatus)
    status: GateSimStatus;
}
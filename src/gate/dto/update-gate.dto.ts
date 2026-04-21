import { PartialType } from '@nestjs/swagger';
import { CreateGateDto } from './create-gate.dto';
import { IsBoolean, IsNumber, IsOptional } from 'class-validator';

export class UpdateGateDto extends PartialType(CreateGateDto) {
    @IsOptional()
    @IsBoolean()
    approved?: boolean;
}

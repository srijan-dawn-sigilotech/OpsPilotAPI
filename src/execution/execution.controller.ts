import { Body, Controller, Get, Param, ParseIntPipe, Post, UseGuards } from '@nestjs/common';
import { ExecutionService } from './execution.service';
import { CurrentUser } from '@/auth/current-user.decorator';
import { CompleteTaskDto } from './dto/complete-task.dto';
import { CompleteGateDto } from './dto/complete-gate.dto';
import { ApiBearerAuth, ApiOperation } from '@nestjs/swagger';
import { JwtAuthGuard } from '@/auth/jwt-auth.guard';
import { RolesGuard } from '@/auth/roles.guard';
import { Roles } from '@/auth/roles.decorator';
import { RoleEnum } from '@/enums/role.enum';

@Controller('execution')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles(RoleEnum.ADMIN, RoleEnum.COMMANDER)
export class ExecutionController {
  constructor(private readonly executionService: ExecutionService) {}
}

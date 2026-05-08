import { Body, Controller, Get, Param, ParseIntPipe, Post, UseGuards } from '@nestjs/common';
import { SimulationService } from './simulation.service';
import { CurrentUser } from '@/auth/current-user.decorator';
import { TaskSimulationDto } from './dto/task-simulation';
import { GateSimulationDto } from './dto/gate-simulation';
import { ApiBearerAuth, ApiOperation } from '@nestjs/swagger';
import { JwtAuthGuard } from '@/auth/jwt-auth.guard';
import { RolesGuard } from '@/auth/roles.guard';
import { Roles } from '@/auth/roles.decorator';
import { RoleEnum } from '@/enums/role.enum';

@Controller('simulation')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles(RoleEnum.ADMIN, RoleEnum.COMMANDER)
export class SimulationController {
  constructor(private readonly simulationService: SimulationService) {}

  @Roles(RoleEnum.ADMIN, RoleEnum.COMMANDER, RoleEnum.OPERATOR)
  @Get('/my-tasks')
  @ApiOperation({ summary: 'Fetch all Runbook Details Which is Currently Simulating + Assigned to Current Operator' })
  getOperatorSimulation(@CurrentUser() userId: number) {
    return this.simulationService.getOperatorSimulation(userId);
  }

  @Roles(RoleEnum.ADMIN, RoleEnum.COMMANDER, RoleEnum.OPERATOR)
  @Post('/complete-task')
  @ApiOperation({ summary: 'Operator will Enter taskId + Feedback to Simulate their task' })
  completeTask(@Body() taskSimulationDto: TaskSimulationDto, @CurrentUser() userId: number) {
    return this.simulationService.completeTask(taskSimulationDto.taskId, taskSimulationDto.feedback, userId);
  }

  @Post('/complete-gate')
  @ApiOperation({ summary: 'Commander will Enter gateId + Approve / Reject to store their Decision' })
  updateGate(@Body() gateSimulationDto: GateSimulationDto, @CurrentUser() userId: number) {
    return this.simulationService.updateGate(gateSimulationDto.gateId, gateSimulationDto.status, userId);
  }

  @Post(':id/start')
  @ApiOperation({ summary: 'Send Runbook Id as Path Params to Start Runbook Simulation' })
  start(@Param('id', ParseIntPipe) runbookId: number, @CurrentUser() userId: number) {
    return this.simulationService.startSimulation(runbookId, userId);
  }

  @Post(':id/stop')
  @ApiOperation({ summary: 'Send Runbook Id as Path Params to Stop Runbook Simulation' })
  stop(@Param('id', ParseIntPipe) runbookId: number, @CurrentUser() userId: number) {
    return this.simulationService.resetSimulation(runbookId, userId);
  }

  @Get(':id')
  @ApiOperation({ summary: 'Fetch all Runbook Details Which is Currently Simulating + Created by Current Commander' })
  getSimulation(@Param('id', ParseIntPipe) runbookId: number, @CurrentUser() userId: number) {
    return this.simulationService.getSimulation(runbookId, userId);
  }
}

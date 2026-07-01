import { Body, Controller, Get, Param, ParseIntPipe, Post, UploadedFiles, UseGuards, UseInterceptors } from '@nestjs/common';
import { ExecutionService } from './execution.service';
import { CurrentUser } from '@/auth/current-user.decorator';
import { CompleteTaskDto } from './dto/complete-task.dto';
import { CompleteGateDto } from './dto/complete-gate.dto';
import { ApiBearerAuth, ApiBody, ApiConsumes, ApiExtraModels, ApiOperation, getSchemaPath } from '@nestjs/swagger';
import { JwtAuthGuard } from '@/auth/jwt-auth.guard';
import { RolesGuard } from '@/auth/roles.guard';
import { Roles } from '@/auth/roles.decorator';
import { RoleEnum } from '@/enums/role.enum';
import { FilesInterceptor } from '@nestjs/platform-express';
import { BlockTaskDto } from './dto/block-task.dto';



@Controller('execution')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles(RoleEnum.ADMIN, RoleEnum.COMMANDER)
export class ExecutionController {
  constructor(private readonly executionService: ExecutionService) {}

  @Roles(RoleEnum.ADMIN, RoleEnum.COMMANDER, RoleEnum.OPERATOR)
  @Get('/my-tasks')
  @ApiOperation({ summary: 'Fetch all Runbook Details Which is Currently Executing + Assigned to Current Operator' })
  getOperatorExecution(@CurrentUser() userId: number) {
    return this.executionService.getOperatorExecution(userId);
  }

  @Post('/activate-task/:id')
  @ApiOperation({ summary: 'Activate a Particular Task by taskId' })
  restartBlockedTask(@Param('id') taskId: number, @CurrentUser() userId: number) {
    return this.executionService.restartBlockedTask(taskId, userId);
  }

  @Roles(RoleEnum.ADMIN, RoleEnum.COMMANDER, RoleEnum.OPERATOR)
  @Post('/start-task/:id')
  @ApiOperation({ summary: 'Operator will Enter taskId to Start their task' })
  startTask(@Param('id') taskId: number, @CurrentUser() userId: number) {
    return this.executionService.startTask(taskId, userId);
  }

  @Roles(RoleEnum.ADMIN, RoleEnum.COMMANDER, RoleEnum.OPERATOR)
  @Post('/block-task')
  @ApiOperation({ summary: 'Operator will Enter taskId + Feedback to Block their task' })
  blockTask(@Body() blockTaskDto: BlockTaskDto, @CurrentUser() userId: number) {
    return this.executionService.blockTask(blockTaskDto.taskId, blockTaskDto.feedback, userId);
  }



  @Roles(RoleEnum.ADMIN, RoleEnum.COMMANDER, RoleEnum.OPERATOR)
  @Post('/complete-task')
  @UseInterceptors(FilesInterceptor('files', 10))
  @ApiConsumes('multipart/form-data')
  @ApiExtraModels(CompleteTaskDto)
  @ApiBody({ schema: { allOf: [{ $ref: getSchemaPath(CompleteTaskDto)},
        { type: 'object', properties: { files: { type: 'array',
              items: { type: 'file', format: 'binary' }}}}]}})
  @ApiOperation({ summary: 'Operator will Enter taskId + Feedback to Execute their task' })
  completeTask(@UploadedFiles() files: Express.Multer.File[],
    @Body() completeTaskDto: CompleteTaskDto, @CurrentUser() userId: number) {
    return this.executionService.completeTask(files, completeTaskDto, userId);
  }



  @Post('/complete-gate')
  @ApiOperation({ summary: 'Commander will Enter gateId + Approve / Reject to store their Decision' })
  updateGate(@Body() completeGateDto: CompleteGateDto, @CurrentUser() userId: number) {
    return this.executionService.updateGate(completeGateDto.gateId, completeGateDto.status, userId);
  }

  @Post(':id/start')
  @ApiOperation({ summary: 'Send Runbook Id as Path Params to Start Runbook Execution' })
  start(@Param('id', ParseIntPipe) runbookId: number, @CurrentUser() userId: number) {
    return this.executionService.startExecution(runbookId, userId);
  }

  @Post(':id/stop')
  @ApiOperation({ summary: 'Send Runbook Id as Path Params to Stop Runbook Execution' })
  stop(@Param('id', ParseIntPipe) runbookId: number, @CurrentUser() userId: number) {
    return this.executionService.stopExecution(runbookId, userId);
  }

  @Post(':id/pause')
  @ApiOperation({ summary: 'Send Runbook Id as Path Params to Pause / Resume Runbook Execution' })
  pause(@Param('id', ParseIntPipe) runbookId: number, @CurrentUser() userId: number) {
    return this.executionService.pauseExecution(runbookId, userId);
  }

  @Get(':id')
  @ApiOperation({ summary: 'Fetch all Runbook Details Which is Currently Executing + Created by Current Commander' })
  getExecution(@Param('id', ParseIntPipe) runbookId: number, @CurrentUser() userId: number) {
    return this.executionService.getExecution(runbookId, userId);
  }
}

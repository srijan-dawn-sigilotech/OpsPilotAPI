import { Post, Body, Get, Query, Param, Patch, Put, Delete, 
  Controller, ParseIntPipe, UseGuards } from '@nestjs/common';
import { TaskService } from './task.service';
import { CreateTaskDto } from './dto/create-task.dto';
import { UpdateTaskDto } from './dto/update-task.dto';
import { FilterTaskDto } from './dto/filter-task.dto';
import { JwtAuthGuard } from '@/auth/jwt-auth.guard';
import { Roles } from '@/auth/roles.decorator';
import { RolesGuard } from '@/auth/roles.guard';
import { RoleEnum } from '@/enums/role.enum';
import { ApiBearerAuth, ApiOperation } from '@nestjs/swagger';
import { CurrentUser } from '@/auth/current-user.decorator';
import { TaskStatusEnum } from '@/enums/task-status.enum';

@Controller('task')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles(RoleEnum.ADMIN, RoleEnum.COMMANDER)
export class TaskController {
  constructor(private readonly taskService: TaskService) {}

  @Post()
  @ApiOperation({ summary: 'Create a new Task Under an Existing Stage' })
  create(@Body() dto: CreateTaskDto, @CurrentUser() userId: number) {
    return this.taskService.create(dto, userId);
  }

  @Get('filter')
  @ApiOperation({ summary: 'Get All Tasks With Optional Filters' })
  filter(@Query() filter: FilterTaskDto, @CurrentUser() userId: number) {
    return this.taskService.filter(filter, userId);
  }

  @Roles(RoleEnum.ADMIN, RoleEnum.COMMANDER, RoleEnum.OPERATOR)
  @Get('my-tasks')
  @ApiOperation({ summary: 'Fetch all Tasks Assigned to Current User (My Tasks Section is Available for all Users)' })
  getAssignedTasks(@CurrentUser() userId: number) {
    return this.taskService.getAssignedTasks(userId);
  }

  @Get(':taskId')
  @ApiOperation({ summary: 'Get a Single Task by Task ID' })
  findOne(@Param('taskId', ParseIntPipe) taskId: number, @CurrentUser() userId: number) {
    return this.taskService.findOne(taskId, userId);
  }

  @Put(':taskId')
  @ApiOperation({ summary: 'Update a Task by ID' })
  update(@Param('taskId', ParseIntPipe) taskId: number,
    @Body() dto: UpdateTaskDto, @CurrentUser() userId: number) {
    return this.taskService.update(taskId, dto, userId);
  }

  @Patch(':id/status')
  @ApiOperation({ summary: 'Update Status of a Task And Dependent Tasks will Automatically get Unlocked' })
  updateStatus(
    @Param('id', ParseIntPipe) taskId: number,
    @Query('status') status: TaskStatusEnum,
  ) {
    return this.taskService.updateStatus(taskId,
      status.toUpperCase() as TaskStatusEnum);
  }

  @Get(':id/dependents')
  @ApiOperation({ summary: 'Fetch all Tasks Which are Dependent on taskId' })
  getDependents(@Param('id', ParseIntPipe) taskId: number) {
    return this.taskService.getDependents(taskId);
  }

  @Delete(':taskId')
  @ApiOperation({ summary: 'Soft Delete a Task by ID' })
  remove(@Param('taskId', ParseIntPipe) taskId: number, @CurrentUser() userId: number) {
    return this.taskService.remove(taskId, userId);
  }
}

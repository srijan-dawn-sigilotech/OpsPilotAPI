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
import { ChangeTaskStatusDto } from './dto/change-task-status.dto';

@Controller('tasks')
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

  @Get()
  @ApiOperation({ summary: 'Get All Tasks With Optional Filters' })
  filter(@Query() filter: FilterTaskDto, @CurrentUser() userId: number) {
    return this.taskService.filter(filter, userId);
  }

  @Roles(RoleEnum.ADMIN, RoleEnum.COMMANDER, RoleEnum.OPERATOR)
  @Get('my-tasks')
  @ApiOperation({ summary: 'Fetch all Tasks Assigned to Current User (My Tasks Section is Available for all Users)' })
  getAssignedTasks(@Query('runbookId') runbookId: number, @CurrentUser() userId: number) {
    return this.taskService.getAssignedTasks(runbookId, userId);
  }

  @Roles(RoleEnum.ADMIN, RoleEnum.COMMANDER, RoleEnum.OPERATOR)
  @Patch('status')
  @ApiOperation({ summary: 'Update Status of a Task And Dependent Tasks will Automatically get Unlocked' })
  changeStatus(@Body() dto: ChangeTaskStatusDto, @CurrentUser() userId: number) {
    return this.taskService.changeStatus(dto.taskId, dto.status, userId);
  }

  @Get(':id/dependency-options')
  @ApiOperation({ summary: 'Fetch all the Valid (Acyclic) + Invalid (Cyclic) Dependency Task Options' })
  getDependencyOptions(@Param('id', ParseIntPipe) taskId: number, @CurrentUser() userId: number) {
    return this.taskService.getDependencyOptions(taskId, userId);
  }

  @Get(':id/dependents')
  @ApiOperation({ summary: 'Fetch all Tasks Which are Dependent on taskId' })
  getDependents(@Param('id', ParseIntPipe) taskId: number) {
    return this.taskService.getDependents(taskId);
  }

  @Get(':id')
  @ApiOperation({ summary: 'Fetch a Single Task by ID' })
  findOne(@Param('id', ParseIntPipe) taskId: number) {
    return this.taskService.findOne(taskId);
  }

  @Put(':id')
  @ApiOperation({ summary: 'Update a Task by ID' })
  update(@Param('id', ParseIntPipe) taskId: number,
    @Body() dto: UpdateTaskDto, @CurrentUser() userId: number) {
    return this.taskService.update(taskId, dto, userId);
  }

  @Delete(':id')
  @ApiOperation({ summary: 'Soft Delete a Task by ID' })
  remove(@Param('id', ParseIntPipe) taskId: number, @CurrentUser() userId: number) {
    return this.taskService.remove(taskId, userId);
  }
}

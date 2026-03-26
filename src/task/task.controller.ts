import { Post, Body, Get, Query, Param, Put, Req, Delete, 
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

@Controller('task')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles(RoleEnum.ADMIN, RoleEnum.COMMANDER)
export class TaskController {
  constructor(private readonly taskService: TaskService) {}

  @Post()
  @ApiOperation({ summary: 'Create a new Task Under an Existing Stage' })
  create(@Body() dto: CreateTaskDto, @Req() req) {
    return this.taskService.create(dto, req.user);
  }

  @Get()
  @ApiOperation({ summary: 'Get All Tasks With Optional Filters' })
  findAll(@Query() filter: FilterTaskDto) {
    return this.taskService.findAll(filter);
  }

  @Get(':taskId')
  @ApiOperation({ summary: 'Get a Single Task by Task ID' })
  findOne(@Param('taskId', ParseIntPipe) taskId: number) {
    return this.taskService.findOne(taskId);
  }

  @Put(':taskId')
  @ApiOperation({ summary: 'Update a Task by ID' })
  update(@Param('taskId', ParseIntPipe) taskId: number,
    @Body() dto: UpdateTaskDto, @Req() req) {
    return this.taskService.update(taskId, dto, req.user);
  }

  @Delete(':taskId')
  @ApiOperation({ summary: 'Soft Delete a Task by ID' })
  remove(@Param('taskId', ParseIntPipe) taskId: number, @Req() req) {
    return this.taskService.softDelete(taskId, req.user);
  }
}
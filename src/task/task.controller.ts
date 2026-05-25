import {
  Post, Body, Get, Query, Param, Patch, Put, Delete,
  Controller, ParseIntPipe, UseGuards,
  UploadedFiles,
  UseInterceptors
} from '@nestjs/common';
import { TaskService } from './task.service';
import { CreateTaskDto } from './dto/create-task.dto';
import { UpdateTaskDto } from './dto/update-task.dto';
import { FilterTaskDto } from './dto/filter-task.dto';
import { JwtAuthGuard } from '@/auth/jwt-auth.guard';
import { Roles } from '@/auth/roles.decorator';
import { RolesGuard } from '@/auth/roles.guard';
import { RoleEnum } from '@/enums/role.enum';
import { ApiBearerAuth, ApiBody, ApiConsumes, ApiExtraModels, ApiOperation, getSchemaPath } from '@nestjs/swagger';
import { CurrentUser } from '@/auth/current-user.decorator';
import { FilesInterceptor } from '@nestjs/platform-express';
import { AssignTaskDto } from './dto/assign-task.dto';

@Controller('tasks')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles(RoleEnum.ADMIN, RoleEnum.COMMANDER)
export class TaskController {
  constructor(private readonly taskService: TaskService) {}

  @Post()
  @UseInterceptors(FilesInterceptor('files', 10))
  @ApiConsumes('multipart/form-data')
  @ApiExtraModels(CreateTaskDto)
  @ApiBody({ schema: { allOf: [{ $ref: getSchemaPath(CreateTaskDto)},
        { type: 'object', properties: { files: { type: 'array',
              items: { type: 'file', format: 'binary' }}}}]}})
  @ApiOperation({ summary: 'Create a new Task Under an Existing Stage' })
  create(@UploadedFiles() files: Express.Multer.File[],
    @Body() dto: CreateTaskDto, @CurrentUser() userId: number) {
    return this.taskService.create(files, dto, userId);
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

  @Patch('assign-user')
  @ApiOperation({ summary: 'Assign User to Task' })
  assignTask(@Body() assignTaskDto: AssignTaskDto, @CurrentUser() userId: number) {
    return this.taskService.assignTask(assignTaskDto.taskId, assignTaskDto.assigneeId, userId)
  }

  @Get(':id/dependency-options')
  @ApiOperation({ summary: 'Fetch all the Valid (Acyclic) + Invalid (Cyclic) Dependency Task Options' })
  getDependencyOptions(@Param('id', ParseIntPipe) taskId: number, @CurrentUser() userId: number) {
    return this.taskService.getDependencyOptions(taskId, userId);
  }

  @Get(':id/same-department')
  @ApiOperation({ summary: 'Fetch all unassigned tasks having same department as current task' })
  getSameDepartmentTasks(@Param('id', ParseIntPipe) taskId: number, @CurrentUser() userId: number) {
    return this.taskService.getSameDepartmentTasks(taskId, userId);
  }

  @Patch(':id/multiple-assign')
  @ApiOperation({ summary: 'Assign all unassigned tasks of same department to the user as current task' })
  assignSameDepartmentTasks(@Param('id', ParseIntPipe) taskId: number, @CurrentUser() userId: number) {
    return this.taskService.assignSameDepartmentTasks(taskId, userId);
  }

  @Get(':id')
  @ApiOperation({ summary: 'Fetch a Single Task by ID' })
  findOne(@Param('id', ParseIntPipe) taskId: number) {
    return this.taskService.findOne(taskId);
  }

  @Put(':id')
  @UseInterceptors(FilesInterceptor('files', 10))
  @ApiConsumes('multipart/form-data')
  @ApiExtraModels(UpdateTaskDto)
  @ApiBody({ schema: { allOf: [{ $ref: getSchemaPath(UpdateTaskDto)},
        { type: 'object', properties: { files: { type: 'array',
              items: { type: 'file', format: 'binary' }}}}]}})
  @ApiOperation({ summary: 'Update a Task by ID' })
  update(@UploadedFiles() files: Express.Multer.File[],
    @Param('id', ParseIntPipe) taskId: number,
    @Body() dto: UpdateTaskDto, @CurrentUser() userId: number) {
    return this.taskService.update(files, taskId, dto, userId);
  }

  @Delete(':id')
  @ApiOperation({ summary: 'Soft Delete a Task by ID' })
  remove(@Param('id', ParseIntPipe) taskId: number, @CurrentUser() userId: number) {
    return this.taskService.remove(taskId, userId);
  }
}

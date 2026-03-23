import { Controller, Get, Post, Body, Put, Param, Delete, Req, ParseIntPipe, UseGuards, Query, DefaultValuePipe } from '@nestjs/common';
import { StageService } from './stage.service';
import { CreateStageDto } from './dto/create-stage.dto';
import { UpdateStageDto } from './dto/update-stage.dto';
import { ApiBearerAuth, ApiOperation, ApiQuery } from '@nestjs/swagger';
import { JwtAuthGuard } from '@/auth/jwt-auth.guard';
import { RolesGuard } from '@/auth/roles.guard';
import { Roles } from '@/auth/roles.decorator';
import { RoleEnum } from '@/enums/role.enum';

@Controller('stage')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles(RoleEnum.ADMIN, RoleEnum.COMMANDER)
export class StageController {
  constructor(private readonly stageService: StageService) {}

  @Post()
  @ApiOperation({ summary: 'Create a new Stage Under an Existing Runbook' })
  create(@Body() dto: CreateStageDto, @Req() req) {
    return this.stageService.create(dto, req.user);
  }

  @Get('filter')
  @ApiOperation({ summary: 'Get all Stages with Optional Filters (runbookId, stageStatusId)' })
  @ApiQuery({ name: 'runbookId', required: false, type: Number })
  @ApiQuery({ name: 'stageStatusId', required: false, type: Number })
  filter(
    @Query('runbookId') runbookId?: number,
    @Query('stageStatusId') stageStatusId?: number,
  ) {
    return this.stageService.filter(
      runbookId ? Number(runbookId) : undefined,
      stageStatusId ? Number(stageStatusId) : undefined,
    );
  }

  @Get(':id')
  @ApiOperation({ summary: 'Get a Single Stage Through Stage ID' })
  findOne(@Param('id', ParseIntPipe) id: number) {
    return this.stageService.findOne(id);
  }
  @Put(':id')
  @ApiOperation({ summary: 'Update a Stage by ID' })
  update(@Param('id', ParseIntPipe) id: number,
    @Body() dto: UpdateStageDto, @Req() req) {
    return this.stageService.update(id, dto, req.user);
  }

  @Delete(':id')
  @ApiOperation({ summary: 'Soft Delete a Stage by ID' })
  remove(@Param('id', ParseIntPipe) id: number, @Req() req) {
    return this.stageService.remove(id, req.user);
  }
}

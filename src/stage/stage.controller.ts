import { Controller, Get, Post, Body, Put, Param, Delete, Req, ParseIntPipe, UseGuards, Query, DefaultValuePipe } from '@nestjs/common';
import { StageService } from './stage.service';
import { CreateStageDto } from './dto/create-stage.dto';
import { UpdateStageDto } from './dto/update-stage.dto';
import { ApiBearerAuth, ApiOperation, ApiQuery } from '@nestjs/swagger';
import { JwtAuthGuard } from '@/auth/jwt-auth.guard';
import { RolesGuard } from '@/auth/roles.guard';
import { Roles } from '@/auth/roles.decorator';
import { RoleEnum } from '@/enums/role.enum';
import { CurrentUser } from '@/auth/current-user.decorator';

@Controller('stage')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles(RoleEnum.ADMIN, RoleEnum.COMMANDER)
export class StageController {
  constructor(private readonly stageService: StageService) {}

  @Post()
  @ApiOperation({ summary: 'Create a new Stage Under an Existing Runbook' })
  create(@Body() dto: CreateStageDto, @CurrentUser() userId: number) {
    return this.stageService.create(dto, userId);
  }

  @Get('filter')
  @ApiOperation({ summary: 'Get all Stages with Required runbookId & Optional Filters (stageStatus)' })
  @ApiQuery({ name: 'runbookId', type: Number, required: true })
  @ApiQuery({ name: 'stageStatus', type: String, required: false })
  filter(@CurrentUser() userId: number,
    @Query('runbookId', ParseIntPipe) runbookId: number,
    @Query('stageStatus') stageStatus?: string
  ) {
    return this.stageService.filter(userId, runbookId, stageStatus);
  }

  @Get(':stageId')
  @ApiOperation({ summary: 'Get a Single Stage Through Stage ID' })
  findOne(@Param('stageId', ParseIntPipe) stageId: number, @CurrentUser() userId: number) {
    return this.stageService.findOne(stageId, userId);
  }

  @Put(':stageId')
  @ApiOperation({ summary: 'Update a Stage by ID' })
  update(@Param('stageId', ParseIntPipe) stageId: number,
    @Body() dto: UpdateStageDto, @CurrentUser() userId: number) {
    return this.stageService.update(stageId, dto, userId);
  }

  @Delete(':stageId')
  @ApiOperation({ summary: 'Soft Delete a Stage by ID' })
  remove(@Param('stageId', ParseIntPipe) stageId: number, @CurrentUser() userId: number) {
    return this.stageService.remove(stageId, userId);
  }
}

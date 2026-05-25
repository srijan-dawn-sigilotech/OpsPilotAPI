import { Controller, Get, Post, Body, Put, Param, Delete, UseGuards, ParseIntPipe, Query, Patch } from '@nestjs/common';
import { GateService } from './gate.service';
import { CreateGateDto } from './dto/create-gate.dto';
import { UpdateGateDto } from './dto/update-gate.dto';
import { ApiBearerAuth, ApiOperation } from '@nestjs/swagger';
import { JwtAuthGuard } from '@/auth/jwt-auth.guard';
import { RolesGuard } from '@/auth/roles.guard';
import { RoleEnum } from '@/enums/role.enum';
import { Roles } from '@/auth/roles.decorator';
import { CurrentUser } from '@/auth/current-user.decorator';
import { FilterGateDto } from './dto/filter-gate.dto';
import { AssignGateDto } from './dto/assign-gate.dto';

@Controller('gates')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles(RoleEnum.ADMIN, RoleEnum.COMMANDER)
export class GateController {
  constructor(private readonly gateService: GateService) {}

  @Post()
  @ApiOperation({ summary: 'Create a new Gate Under an Existing Stage' })
  create(@Body() createGateDto: CreateGateDto, @CurrentUser() userId: number) {
    return this.gateService.create(createGateDto, userId);
  }

  @Get()
  @ApiOperation({ summary: 'Fetch all Gates Made by the Current User' })
  filter(@Query() filterGateDto: FilterGateDto, @CurrentUser() userId: number) {
    return this.gateService.filter(filterGateDto, userId);
  }

  @Patch('assign-user')
  @ApiOperation({ summary: 'Assign User to Task' })
  assignTask(@Body() assignGateDto: AssignGateDto, @CurrentUser() userId: number) {
    return this.gateService.assignGate(assignGateDto.gateId, assignGateDto.assigneeId, userId)
  }

  @Get(':id')
  @ApiOperation({ summary: 'Fetch a Single Gate by ID' })
  findOne(@Param('id', ParseIntPipe) gateId: number) {
    return this.gateService.findOne(gateId);
  }

  @Put(':id')
  @ApiOperation({ summary: 'Update a Gate by ID'})
  update(@Param('id', ParseIntPipe) gateId: number, 
  @Body() updateGateDto: UpdateGateDto, @CurrentUser() userId: number) {
    return this.gateService.update(gateId, updateGateDto, userId);
  }

  @Delete(':id')
  @ApiOperation({ summary: 'Soft Delete a Gate by ID' })
  remove(@Param('id', ParseIntPipe) gateId: number, @CurrentUser() userId: number) {
    return this.gateService.remove(gateId, userId);
  }
}

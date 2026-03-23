import { Controller, Post, Get, Put, Delete, Body, UseGuards, Req, Param, ParseIntPipe } from '@nestjs/common';
import { ApiBearerAuth, ApiParam, ApiOperation, ApiQuery } from '@nestjs/swagger';
import { RunbookService } from './runbook.service';
import { CreateRunbookDto } from './dto/create-runbook.dto';
import { UpdateRunbookDto } from './dto/update-runbook.dto';
import { JwtAuthGuard } from '@/auth/jwt-auth.guard';
import { RolesGuard } from '@/auth/roles.guard';
import { Roles } from '@/auth/roles.decorator';
import { RoleEnum } from '@/enums/role.enum';

@Controller('runbooks')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles(RoleEnum.ADMIN, RoleEnum.COMMANDER)
export class RunbookController {
  constructor(private readonly runbookService: RunbookService) {}

  // ✅ CREATE
  @Post()
  @ApiOperation({ summary: 'Create a new Runbook' })
  create(@Body() dto: CreateRunbookDto, @Req() req) {
    return this.runbookService.create(dto, req.user);
  }

  // ✅ GET ALL
  @Get()
  @ApiOperation({ summary: 'Read all Runbooks Created by Current User' })
  findAll(@Req() req) {
    return this.runbookService.findAll(req.user.userId);
  }

  // ✅ GET ONE
  @Get(':id')
  @ApiOperation({ summary: 'Read a Single Runbook Through Runbook Id' })
  findOne(@Param('id', ParseIntPipe) id: number, @Req() req) {
    return this.runbookService.findOne(id, req.user.userId);
  }

  // ✅ UPDATE
  @Put(':id')
  @ApiOperation({ summary: 'Update Runbook by Id' })
  update(@Param('id', ParseIntPipe) id: number, 
  @Body() dto: UpdateRunbookDto, @Req() req) {
    return this.runbookService.update(id, dto, req.user);
  }

  // ✅ DELETE (soft)
  @Delete(':id')
  @ApiOperation({ summary: 'Soft Delete a Runbook' })
  remove(@Param('id', ParseIntPipe) id: number, @Req() req) {
    return this.runbookService.softDelete(id, req.user);
  }
}

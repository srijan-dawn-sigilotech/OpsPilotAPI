import { Controller, Post, Get, Body, UseGuards, Request, Param, ParseIntPipe, Query, ParseEnumPipe, DefaultValuePipe } from '@nestjs/common';
import { ApiBearerAuth, ApiParam, ApiOperation, ApiQuery } from '@nestjs/swagger';
import { RunbookService } from './runbook.service';
import { CreateRunbookDto } from './dto/create-runbook.dto';
import { JwtAuthGuard } from '@/auth/jwt-auth.guard';
import { RolesGuard } from '@/auth/roles.guard';
import { Roles } from '@/auth/roles.decorator';
import { RoleEnum } from '@/enums/role.enum';
import { RunbookStatus } from '@/enums/runbook-status.enum';

@Controller('runbooks')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles(RoleEnum.ADMIN, RoleEnum.COMMANDER)
export class RunbookController {
  constructor(private readonly runbookService: RunbookService) {}

  @Post()
  @ApiOperation({ summary: 'Commader can create a new runbook' })
  create(@Body() createDto: CreateRunbookDto, @Request() req) {
    return this.runbookService.create(createDto, req.user);
  }

  @Get(':id')
  @ApiParam({ name: 'id', type: Number, description: 'Commander ID' })
  @ApiQuery({ name: 'status', required: false, enum: RunbookStatus, 
    schema: { default: RunbookStatus.DRAFT }, description: 'Filter runbooks by status' })
  @ApiOperation({ summary: 'Fetch a specific runbook by Commander ID' })
  getRunbooksByCommanderId(
    @Param('id', ParseIntPipe) id: number,
    @Query('status', 
      new DefaultValuePipe(RunbookStatus.DRAFT),
      new ParseEnumPipe(RunbookStatus), 
    ) status?: RunbookStatus
  ) {
    return this.runbookService.getRunbooksByCommanderId(id, status);
  }
}

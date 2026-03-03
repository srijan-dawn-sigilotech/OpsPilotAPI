import { Controller, Post, Get, Body, UseGuards, Request, } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation } from '@nestjs/swagger';
import { RunbookService } from './runbook.service';
import { CreateRunbookDto } from './dto/create-runbook.dto';
import { JwtAuthGuard } from '@/auth/jwt-auth.guard';
import { RolesGuard } from '@/auth/roles.guard';
import { Roles } from '@/auth/roles.decorator';
import { Role } from '@/enums/role.enum';

@Controller('runbook')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles(Role.COMMANDER)
export class RunbookController {
  constructor(private readonly runbooksService: RunbookService) {}

  @Post()
  @ApiOperation({ summary: 'Commader can create a new runbook' })
  create(@Body() createDto: CreateRunbookDto, @Request() req) {
    return this.runbooksService.create(createDto, req.user);
  }

  @Get('my')
  @ApiOperation({ summary: 'Fetch runbooks created by the authenticated commander' })
  getMyRunbooks(@Request() req) {
    return this.runbooksService.findAllByCommander(req.user.id);
  }
}
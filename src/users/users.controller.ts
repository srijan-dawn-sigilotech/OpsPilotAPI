import { Controller, Get, Param, ParseIntPipe, UseGuards } from '@nestjs/common';
import { UsersService } from './users.service';
import { ApiParam, ApiOperation, ApiBearerAuth } from '@nestjs/swagger';
import { JwtAuthGuard } from '@/auth/jwt-auth.guard';
import { Roles } from '@/auth/roles.decorator';
import { RoleEnum } from '@/enums/role.enum';
import { RolesGuard } from '@/auth/roles.guard';

@Controller('users')
export class UsersController {
  constructor(private readonly usersService: UsersService) {}

  @ApiBearerAuth()
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(RoleEnum.ADMIN)
  @Get('getAllUsers/:id')
  @ApiParam({ name: 'id', type: Number, description: 'Company ID' })
  @ApiOperation({ summary: 'Fetch all users Belonging to this Company ID (Admin Only)' })
  getAllUsersWithThisCompanyId(
    @Param('id', ParseIntPipe) id: number) {
    return this.usersService.getAllUsersWithThisCompanyId(id);
  }
}
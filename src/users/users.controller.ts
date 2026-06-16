import { Controller, UseGuards, Get, Query, Patch, Body, ParseIntPipe } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation } from '@nestjs/swagger';
import { UsersService } from './users.service';
import { JwtAuthGuard } from '@/auth/jwt-auth.guard';
import { Roles } from '@/auth/roles.decorator';
import { RoleEnum } from '@/enums/role.enum';
import { RolesGuard } from '@/auth/roles.guard';
import { CurrentUser } from '@/auth/current-user.decorator';
import { EditUserDetailsDto } from './dto/edit-user-details.dto';

@ApiBearerAuth()
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles(RoleEnum.ADMIN, RoleEnum.COMMANDER)
@Controller('users')
export class UsersController {
  constructor(private readonly usersService: UsersService) {}

  @Patch()
  @ApiOperation({ summary: 'Edit User Details (username & phoneNumber) in Settings page' })
  editUserDetails(@Body() dto: EditUserDetailsDto, @CurrentUser() userId: number) {
    return this.usersService.editUserDetails(dto, userId);
  }

  @Get()
  @ApiOperation({ summary: 'Fetch all Users Belonging to this Company ID (User Onboarding Page + Assigned To List)' })
  getUsersByCompanyId(@Query('companyId', ParseIntPipe) companyId: number) {
    return this.usersService.getUsersByCompanyId(companyId);
  }

  @Get('/commanders')
  @ApiOperation({ summary: 'Fetch only Admins & Commanedrs Belonging to this Company ID' })
  getCommandersByCompanyId(@CurrentUser('all') all:any) {
    return this.usersService.getCommandersByCompanyId(all.company.companyId);
  }
}

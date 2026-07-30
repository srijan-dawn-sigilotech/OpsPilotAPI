import { Body, Controller, Get, HttpCode, HttpStatus, Post, Req, Res, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation } from '@nestjs/swagger';
import { AuthService } from './auth.service';
import { RegisterDto } from './dto/register.dto';
import { LoginDto } from './dto/login.dto';
import { JwtAuthGuard } from './jwt-auth.guard';
import { RolesGuard } from './roles.guard';
import { Roles } from './roles.decorator';
import { RoleEnum } from '@/enums/role.enum';
import { CompanyRegisterDto } from './dto/company-register.dto';
import { CurrentUser } from './current-user.decorator';
import type { Request, Response } from 'express';

@Controller('auth')
export class AuthController {
  constructor(private readonly authService: AuthService) {}

  @Post('create-company')
  @ApiOperation({ summary: 'Company Registration' })
  createCompany(@Body() companyRegisterDto: CompanyRegisterDto) {
    return this.authService.createCompany(companyRegisterDto)
  }

  @ApiBearerAuth()
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(RoleEnum.ADMIN)
  @Post('register')
  @ApiOperation({ summary: 'Register a new user (Admin Only)' })
  register(@Body() registerDto: RegisterDto, @CurrentUser() userId: number) {
    return this.authService.register(registerDto, userId);
  }

  @Post('login')
  @HttpCode(HttpStatus.ACCEPTED)
  @ApiOperation({ summary: 'Login and get JWT token' })
  login(@Body() loginDto: LoginDto, @Res({ passthrough: true }) res: Response) {
    return this.authService.login(loginDto, res);
  }

  @Post('refresh')
  refresh(@Req() req: Request) {
    return this.authService.refresh(req);
  }

  @ApiBearerAuth()
  @UseGuards(JwtAuthGuard)
  @Get('me')
  @ApiOperation({ summary: 'Info About Current User' })
  aboutMe(@CurrentUser() userId: number) {
    return this.authService.aboutMe(userId);
  }
}

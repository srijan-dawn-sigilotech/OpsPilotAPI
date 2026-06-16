import { Body, Controller, Get, HttpCode, HttpStatus, Post, Req, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation } from '@nestjs/swagger';
import { AuthService } from './auth.service';
import { RegisterDto } from './dto/register.dto';
import { LoginDto } from './dto/login.dto';
import { JwtAuthGuard } from './jwt-auth.guard';
import { RolesGuard } from './roles.guard';
import { Roles } from './roles.decorator';
import { RoleEnum } from '@/enums/role.enum';
import { CompanyRegisterDto } from './dto/company-register.dto';
import { CurrentUser, type JwtPayload } from './current-user.decorator';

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
  register(@Body() registerDto: RegisterDto, @Req() req) {
    return this.authService.register(registerDto, req.user.company.companyId);
  }

  @Post('login')
  @HttpCode(HttpStatus.ACCEPTED)
  @ApiOperation({ summary: 'Login and get JWT token' })
  login(@Body() loginDto: LoginDto) {
    return this.authService.login(loginDto);
  }

  @ApiBearerAuth()
  @UseGuards(JwtAuthGuard)
  @Get('me')
  @ApiOperation({ summary: 'Info About Current User' })
  aboutMe(@CurrentUser('all') user: JwtPayload) {
    return this.authService.aboutMe(user);
  }
}

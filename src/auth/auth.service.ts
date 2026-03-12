import { Injectable, UnauthorizedException, ConflictException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import * as bcrypt from 'bcrypt';
import { JwtService } from '@nestjs/jwt';
import { User } from '@/users/entities/user.entity';
import { RegisterDto } from './dto/register.dto';
import { LoginDto } from './dto/login.dto';
import { Role } from '@/roles/entities/role.entity';
import { Company } from '@/company/entities/company.entity';
import { CompanyRegisterDto } from './dto/companyRegister.dto';

@Injectable()
export class AuthService {
  constructor(
    @InjectRepository(Company)
    private companyRepo: Repository<Company>,

    @InjectRepository(User)
    private userRepo: Repository<User>,

    @InjectRepository(Role)
    private roleRepo: Repository<Role>,

    private jwtService: JwtService,
  ) {}

  async createCompany(companyRegisterDto: CompanyRegisterDto) {
    const existing_name = await this.companyRepo.findOne({
      where: { companyName: companyRegisterDto.companyName },
    });

    if (existing_name) {
      throw new ConflictException('Company Name Already Exists');
    }

    const existing_email = await this.companyRepo.findOne({
      where: { adminEmail: companyRegisterDto.adminEmail },
    });

    if (existing_email) {
      throw new ConflictException('Email Already Exists');
    }

    const hashed = await bcrypt.hash(companyRegisterDto.adminPassword, 10);

    const company = this.companyRepo.create({
      companyName: companyRegisterDto.companyName,
      adminEmail: companyRegisterDto.adminEmail,
      adminPassword: hashed,
      description: companyRegisterDto.description,
    });

    await this.companyRepo.save(company);

    const adminRole = await this.roleRepo.findOne({
      where: { roleName: 'ADMIN' },
    });

    if (!adminRole) {
      throw new ConflictException('Admin Role Not Found');
    }

    const adminUser = this.userRepo.create({
      email: company.adminEmail,
      password: hashed,
      username: company.companyName,
      role: adminRole,
      company: company,
    });

    await this.userRepo.save(adminUser);

    return {
      message: 'Company Registered Successfully',
      company: {
        companyId: company.companyId,
        companyName: company.companyName,
        adminEmail: company.adminEmail,
        description: company.description,
        createdAt: company.createdAt,
      },
    };
  }

  async register(registerDto: RegisterDto, companyId: number) {
    const existing = await this.userRepo.findOne({
      where: { email: registerDto.email },
    });

    if (existing) {
      throw new ConflictException('Email Already Exists');
    }

    const hashed = await bcrypt.hash(registerDto.password, 10);

    const role = await this.roleRepo.findOne({
      where: { roleName: registerDto.role },
    });

    if (!role) {
      throw new UnauthorizedException('Invalid role');
    }

    const user = this.userRepo.create({
      email: registerDto.email,
      password: hashed,
      username: registerDto.username,
      role: role,
      company: { companyId: companyId },
    });

    await this.userRepo.save(user);

    return {
      message: 'User Registered Successfully',
      user: {
        userId: user.userId,
        email: user.email,
        username: user.username,
        role: user.role.roleName,
        companyId: user.company.companyId,
      },
    };
  }

  async login(loginDto: LoginDto) {
    const user = await this.userRepo.findOne({
      where: { email: loginDto.email },
    });

    if (!user) {
      throw new UnauthorizedException('Invalid Email');
    }

    const isMatch = await bcrypt.compare(loginDto.password, user.password);

    if (!isMatch) {
      throw new UnauthorizedException('Invalid Password');
    }

    const company = {
      companyId: user.company.companyId,
      companyName: user.company.companyName,
      adminEmail: user.company.adminEmail,
      description: user.company.description,
    };

    const payload = {
      userId: user.userId,
      email: user.email,
      username: user.username,
      role: user.role.roleName,
      createdAt: user.createdAt,
      company,
    };

    const token = this.jwtService.sign(payload);

    return {
      message: 'Login Successful',
      access_token: token,
    };
  }

  async getAllUsers() {
    return this.userRepo.createQueryBuilder('user')
      // leftJoin avoids loading all columns, unlike leftJoinAndSelect
      .leftJoin('user.role', 'role') 
      .leftJoin('user.company', 'company')
      .select([
        'user.userId', 
        'user.email', 
        'user.username', 
        'user.createdAt',
        'role.roleName',     // Only roleName
        'company.companyId'  // Only companyId
      ])
      .getMany();
  }   // USE createQueryBuilder('...') FOR TABLE JOINS & SPECIFIC SELECT

  async aboutMe(user: any) {
    return {
      message: 'Current User Info',
      user
    }
  }
}
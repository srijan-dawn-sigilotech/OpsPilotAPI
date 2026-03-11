import { Injectable, UnauthorizedException, ConflictException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import * as bcrypt from 'bcrypt';
import { JwtService } from '@nestjs/jwt';
import { User } from '@/users/entities/user.entity';
import { RegisterDto } from './dto/register.dto';
import { LoginDto } from './dto/login.dto';
import { Role } from '@/roles/entities/role.entity';

@Injectable()
export class AuthService {
  constructor(
    @InjectRepository(User)
    private userRepo: Repository<User>,
    @InjectRepository(Role)
    private roleRepo: Repository<Role>,
    private jwtService: JwtService,
  ) {}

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

    const payload = {
      userId: user.userId,
      email: user.email,
      username: user.username,
      role: user.role.roleName,
      companyId: user.company.companyId,
    };

    const token = this.jwtService.sign(payload);

    return {
      message: 'Login Successful',
      access_token: token,
      user: {
        userId: user.userId,
        email: user.email,
        username: user.username,
        role: user.role.roleName,
        companyId: user.company.companyId,
      },
    };
  }

  async getAllUsers() {
    return this.userRepo.find({
      select: ['userId', 'email', 'username', 'role', 'createdAt', 'company'],
    });
  }
}
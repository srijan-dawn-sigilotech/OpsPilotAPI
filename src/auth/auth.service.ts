import { Injectable, UnauthorizedException, ConflictException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import * as bcrypt from 'bcrypt';
import { JwtService } from '@nestjs/jwt';
import { User } from '@/users/entities/user.entity';
import { RegisterDto } from './dto/register.dto';
import { LoginDto } from './dto/login.dto';

@Injectable()
export class AuthService {
  constructor(
    @InjectRepository(User)
    private userRepo: Repository<User>,
    private jwtService: JwtService,
  ) {}

  async register(registerDto: RegisterDto) {
    const existing = await this.userRepo.findOne({
      where: { email: registerDto.email },
    });

    if (existing) {
      throw new ConflictException('Email Already Exists');
    }

    const hashed = await bcrypt.hash(registerDto.password, 10);

    const user = this.userRepo.create({
      email: registerDto.email,
      password: hashed,
      username: registerDto.username,
      role: registerDto.role, // if not provided → default viewer
    });

    await this.userRepo.save(user);

    return {
      message: 'User Registered Successfully',
      user: {
        userId: user.userId,
        email: user.email,
        username: user.username,
        role: user.role,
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

    const payload = { userId: user.userId, email: user.email, role: user.role };
    const token = this.jwtService.sign(payload);

    return {
      message: 'Login Successful',
      access_token: token,
      user: {
        userId: user.userId,
        email: user.email,
        username: user.username,
        role: user.role,
      },
    };
  }

  async getAllUsers() {
    return this.userRepo.find({
      select: ['userId', 'email', 'username', 'role', 'createdAt'],
    });
  }
}
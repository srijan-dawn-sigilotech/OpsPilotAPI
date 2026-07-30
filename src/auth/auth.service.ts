import { Injectable, UnauthorizedException, ConflictException, NotFoundException, BadRequestException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { DataSource, Repository } from 'typeorm';
import * as bcrypt from 'bcrypt';
import { JwtService } from '@nestjs/jwt';
import { User } from '@/users/entities/user.entity';
import { RegisterDto } from './dto/register.dto';
import { LoginDto } from './dto/login.dto';
import { Role } from '@/roles/entities/role.entity';
import { Company } from '@/company/entities/company.entity';
import { CompanyRegisterDto } from './dto/company-register.dto';
import { PasswordService } from '@/password/password.service';
import { MailService } from '@/mail/mail.service';
import { ConfigService } from '@nestjs/config';
import ms, { StringValue } from 'ms';
import type { Request, Response } from 'express';



@Injectable()
export class AuthService {
  private readonly pepper: string;
  private readonly saltRounds: number;
  private readonly isProduction: boolean;
  private readonly jwtRefreshSecret: string;
  private readonly jwtAccessExpiresIn: StringValue;
  private readonly jwtRefreshExpiresIn: StringValue;

  constructor(
    @InjectRepository(User)
    private userRepo: Repository<User>,
    @InjectRepository(Role)
    private roleRepo: Repository<Role>,
    @InjectRepository(Company)
    private companyRepo: Repository<Company>,

    private passwordService: PasswordService,
    private jwtService: JwtService,
    private readonly configService: ConfigService,
    private readonly dataSource: DataSource,
    private readonly mailService: MailService,

  ) {
      this.pepper = this.configService.getOrThrow('PEPPER');
      this.saltRounds = Number(this.configService.getOrThrow('SALT_ROUNDS'));
      this.isProduction = this.configService.getOrThrow('ENVIRONMENT') !== 'development';
      this.jwtRefreshSecret = this.configService.getOrThrow('JWT_REFRESH_SECRET');
      this.jwtAccessExpiresIn = this.configService.getOrThrow('JWT_EXPIRES_IN');
      this.jwtRefreshExpiresIn = this.configService.getOrThrow('JWT_REFRESH_EXPIRES_IN');
  }



  async createCompany(companyRegisterDto: CompanyRegisterDto) {
    const [existingCompany, existingUser] = await Promise.all([
      this.companyRepo.findOneBy({
        companyName: companyRegisterDto.companyName,
      }),
      this.userRepo.findOneBy({ email: companyRegisterDto.adminEmail }),
    ]);

    if (existingCompany) {
      throw new ConflictException('Company Name Already Exists');
    }
    if (existingUser) {
      throw new ConflictException('Email Already Exists');
    }

    const adminRole = await this.roleRepo.findOneByOrFail({
      roleName: 'ADMIN',
    });
    const hashedPassword = await bcrypt.hash(
      companyRegisterDto.adminPassword + this.pepper, this.saltRounds,
    );

    const result = await this.dataSource.transaction(
      async (manager) => {
      const company = manager.create(Company, {
        companyName: companyRegisterDto.companyName,
        adminEmail: companyRegisterDto.adminEmail,
        adminPassword: hashedPassword,
        description: companyRegisterDto.description,
      });
      await manager.save(company);

      const adminUser = manager.create(User, {
        email: company.adminEmail,
        password: hashedPassword,
        isTempPass: false,
        username: company.companyName,
        role: adminRole,
        company,
      });

      await manager.save(adminUser);
      return company;
    });

    await this.mailService.sendCompanyAccountCreatedMail({
      operatorName: result.companyName,
      companyName: result.companyName,
      adminEmail: result.adminEmail,
      mailTo: result.adminEmail,
    });

    return {
      message: 'Company Registered Successfully',
      company: {
        companyId: result.companyId,
        companyName: result.companyName,
        adminEmail: result.adminEmail,
        description: result.description,
        createdAt: result.createdAt,
      },
    };
  }



  async register(registerDto: RegisterDto, userId: number) {
    const existing = await this.userRepo.findOneBy({ email: registerDto.email });
    if (existing) {
      throw new ConflictException('Email Already Exists');
    }

    const role = await this.roleRepo.findOneBy({ roleName: registerDto.role });
    if (!role) {
      throw new UnauthorizedException('Invalid role');
    }

    const admin = await this.userRepo.findOneBy({ userId });
    const company = await this.companyRepo.findOneBy({ companyId: admin?.company.companyId });
    if (!company) {
      throw new NotFoundException(`Company with ID ${admin?.company.companyId} not found`);
    }

    if ((registerDto.countryCode != null) !== (registerDto.phoneNumber != null)) {
      throw new BadRequestException('Country Code and Phone Number must be Provided Together');
    }

    const user = await this.userRepo.save(
      this.userRepo.create({
        email: registerDto.email,
        username: registerDto.username,
        countryCode: registerDto?.countryCode,
        phoneNumber: registerDto?.phoneNumber,
        role, company,
    }));
    await this.passwordService.generateTemporaryPassword(user.email);

    return {
      message: 'User Registered Successfully',
      user: {
        userId: user.userId,
        email: user.email,
        username: user.username,
        countryCode: user.countryCode,
        phoneNumber: user.phoneNumber,
        role: user.role.roleName,
        companyId: user.company.companyId,
    }};
  }



  async login(loginDto: LoginDto, res: Response) {
    const user = await this.userRepo.findOneBy({ email: loginDto.email });
    if (!user) {
      throw new UnauthorizedException('Invalid Email / Password');
    }

    const isMatch = await bcrypt.compare(
      loginDto.password + this.pepper,
      user.password,
    );
    if (!isMatch) {
      throw new UnauthorizedException('Invalid Email / Password');
    }

    const accessToken = this.jwtService.sign({
      userId: user.userId,
      role: user.role.roleName,
      companyId: user.company.companyId,
    });

    if (user.isTempPass === true) {
      return {
        message: 'Temporary Password Used. Reset Password Required.',
        resetRequired: true,
        userId: user.userId,
        access_token: accessToken,
      };
    }

    const refreshToken = this.jwtService.sign(
      { userId: user.userId }, {
        secret: this.jwtRefreshSecret,
        expiresIn: this.jwtRefreshExpiresIn,
    });

    await this.userRepo.update(user.userId, {
      refreshToken: await bcrypt.hash(refreshToken, this.saltRounds),
      refreshExpiresAt: new Date(Date.now() + Number(ms(this.jwtRefreshExpiresIn))),
    });

    res.cookie('refreshToken', refreshToken, {
      httpOnly: true, sameSite: 'strict',
      secure: this.isProduction,
      maxAge: Number(ms(this.jwtRefreshExpiresIn)),
    });

    return {
      message: 'Login Successful',
      access_token: accessToken,
      expiresAt: new Date(Date.now() +
        Number(ms(this.jwtAccessExpiresIn))),
    };
  }



  async refresh(req: Request) {
    const refreshToken = req.cookies.refreshToken;
    if (!refreshToken) {
      throw new UnauthorizedException('Unauthorized User');
    }

    const { userId } = this.jwtService.verify(
      refreshToken, { secret: this.jwtRefreshSecret }
    );
    const user = await this.userRepo.findOneBy({ userId });

    if (!user || !user.refreshToken || !user.refreshExpiresAt
      || user.refreshExpiresAt < new Date() ||
      !(await bcrypt.compare(refreshToken, user.refreshToken))) {
        throw new UnauthorizedException('Unauthorized User');
    }

    return {
      access_token: this.jwtService.sign({
        userId, role: user.role.roleName,
        companyId: user.company.companyId,
      }), expiresAt: new Date(Date.now() +
        Number(ms(this.jwtAccessExpiresIn))),
    }
  }



  async logout(userId: number, res: Response) {
    await this.userRepo.update(userId, {
      refreshToken: null,
      refreshExpiresAt: null,
    });

    res.clearCookie('refreshToken', {
      httpOnly: true,
      sameSite: 'strict',
      secure: this.isProduction,
    });

    return { message: 'Logout Successful' };
  }



  async aboutMe(userId: number) {
    const user = await this.userRepo
      .createQueryBuilder('user')
      .leftJoin('user.role', 'role')
      .leftJoin('user.company', 'company')
      .select([
        'user.userId AS "userId"',
        'user.email AS "email"',
        'user.username AS "username"',
        'role.roleName AS "role"',
        'user.countryCode AS "countryCode"',
        'user.phoneNumber AS "phoneNumber"',
        'user.createdAt AS "createdAt"',
        'company.companyId AS "company_companyId"',
        'company.companyName AS "company_companyName"',
      ])
      .where('user.userId = :userId', { userId })
      .getRawOne();

    return {
      message: 'Current User Info',
      user: {
        userId: user.userId,
        email: user.email,
        username: user.username,
        role: user.role,
        countryCode: user.countryCode,
        phoneNumber: user.phoneNumber,
        createdAt: user.createdAt,
        company: {
          companyId: user.company_companyId,
          companyName: user.company_companyName,
        },
      },
    };
  }
}

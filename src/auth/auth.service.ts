import {
  Injectable,
  UnauthorizedException,
  ConflictException,
  NotFoundException,
  InternalServerErrorException,
  BadRequestException,
} from '@nestjs/common';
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
import { JwtPayload } from './current-user.decorator';
import { MailService } from '@/mail/mail.service';

@Injectable()
export class AuthService {
  constructor(
    @InjectRepository(User)
    private userRepo: Repository<User>,

    @InjectRepository(Role)
    private roleRepo: Repository<Role>,

    @InjectRepository(Company)
    private companyRepo: Repository<Company>,

    private passwordService: PasswordService,
    private jwtService: JwtService,
    private readonly dataSource: DataSource,
    private readonly mailService: MailService,
  ) {}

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
      companyRegisterDto.adminPassword + process.env.PEPPER,
      Number(process.env.SALT_ROUNDS),
    );

    const result = await this.dataSource.transaction(async (manager) => {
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

    await this.mailService.SendCompanyAccountCreatedMail({
      operatorName: result.companyName,
      companyName: result.companyName,
      adminEmail: result.adminEmail,
      mailTo: result.adminEmail,
      riyasoUrl: process.env.APP_URL!,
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



  async register(registerDto: RegisterDto, companyId: number) {
    const existing = await this.userRepo.findOneBy({
      email: registerDto.email,
    });
    if (existing) {
      throw new ConflictException('Email Already Exists');
    }

    const role = await this.roleRepo.findOneBy({ roleName: registerDto.role });
    if (!role) {
      throw new UnauthorizedException('Invalid role');
    }

    const company = await this.companyRepo.findOneBy({ companyId });
    if (!company) {
      throw new NotFoundException(`Company with ID ${companyId} not found`);
    }

    if ((registerDto.countryCode === undefined) !== (registerDto.phoneNumber === undefined)) {
      throw new BadRequestException(
        'Country Code and Phone Number must be Provided Together',
      );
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



  async login(loginDto: LoginDto) {
    const user = await this.userRepo.findOneBy({ email: loginDto.email });
    if (!user) {
      throw new UnauthorizedException('Invalid Email / Password');
    }

    const isMatch = await bcrypt.compare(
      loginDto.password + process.env.PEPPER,
      user.password,
    );
    if (!isMatch) {
      throw new UnauthorizedException('Invalid Email / Password');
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
      phoneNumber: user.phoneNumber,
      createdAt: user.createdAt,
      company,
    };

    const token = this.jwtService.sign(payload);
    const decoded = this.jwtService.decode(token);
    const expiresAt = new Date(decoded.exp * 1000);

    if (user.isTempPass === true) {
      return {
        message: 'Temporary Password Used. Reset Password Required.',
        resetRequired: true,
        userId: user.userId,
        access_token: token,
      };
    }

    return {
      message: 'Login Successful',
      access_token: token,
      expiresAt,
    };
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

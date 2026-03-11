import { ConflictException, Injectable } from '@nestjs/common';
import { CompanyRegisterDto } from './dto/companyRegister.dto';
import { Repository } from 'typeorm';
import * as bcrypt from 'bcrypt';
import { InjectRepository } from '@nestjs/typeorm';
import { Company } from './entities/company.entity';
import { User } from '@/users/entities/user.entity';
import { Role } from '@/roles/entities/role.entity';

@Injectable()
export class CompanyService {
  constructor(
    @InjectRepository(Company)
    private readonly companyRepo: Repository<Company>,

    @InjectRepository(User)
    private readonly userRepo: Repository<User>,

    @InjectRepository(Role)
    private readonly roleRepo: Repository<Role>,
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
}

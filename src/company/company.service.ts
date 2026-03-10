import { ConflictException, Injectable } from '@nestjs/common';
import { CompanyRegisterDto } from './dto/companyRegister.dto';
import { Repository } from 'typeorm';
import * as bcrypt from 'bcrypt';
import { JwtService } from '@nestjs/jwt';
import { InjectRepository } from '@nestjs/typeorm';
import { Company } from './entities/company.entity';
import { CompanyLoginDto } from './dto/companyLogin.dto';

@Injectable()
export class CompanyService {
  constructor(
    @InjectRepository(Company)
    private readonly companyRepo: Repository<Company>,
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

  async adminLogin(companyLoginDto: CompanyLoginDto) {
    const company = await this.companyRepo.findOne({
      where: { adminEmail: companyLoginDto.adminEmail },
    });

    if (!company) {
      throw new ConflictException('Invalid Email or Password');
    }

    const isMatch = await bcrypt.compare(companyLoginDto.adminPassword, company.adminPassword);

    if (!isMatch) {
      throw new ConflictException('Invalid Email or Password');
    }

    const payload = { companyId: company.companyId, email: company.adminEmail, role: 'ADMIN' };
    const token = this.jwtService.sign(payload);

    return {
      message: 'Admin Login Successful',
      access_token: token,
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

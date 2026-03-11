import { Body, Controller, Post } from '@nestjs/common';
import { CompanyService } from './company.service';
import { ApiOperation } from '@nestjs/swagger';
import { CompanyRegisterDto } from './dto/companyRegister.dto';

@Controller('company')
export class CompanyController {
  constructor(private readonly companyService: CompanyService) {}

  @Post('create')
  @ApiOperation({ summary: 'Create a new company' })
  createCompany(@Body() companyRegisterDto: CompanyRegisterDto) {
    return this.companyService.createCompany(companyRegisterDto);
  }
}

import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { User } from './entities/user.entity';

@Injectable()
export class UsersService {
  constructor(
    @InjectRepository(User)
    private userRepo: Repository<User>
  ) {}

  async getUsersByCompanyId(companyId: number) {
    return await this.userRepo.createQueryBuilder('user')
      .leftJoin('user.role', 'role')
      .leftJoin('user.company', 'company')
      .select('user.userId', 'userId')
      .addSelect('user.email', 'email')
      .addSelect('user.username', 'username')
      .addSelect('user.createdAt', 'createdAt')
      .addSelect('role.roleName', 'roleName')
      .where('company.companyId = :companyId', {companyId})
      .orderBy('user.userId').getRawMany();
  }

  async getCommandersByCompanyId(companyId: number) {
    return await this.userRepo.createQueryBuilder('user')
      .leftJoin('user.role', 'role')
      .leftJoin('user.company', 'company')
      .select('user.userId', 'userId')
      .addSelect('user.email', 'email')
      .addSelect('user.username', 'username')
      .addSelect('user.createdAt', 'createdAt')
      .addSelect('role.roleName', 'roleName')
      .where('company.companyId = :companyId', {companyId})
      .andWhere('role.roleName IN (:...roles)', { roles: ['COMMANDER', 'ADMIN'] })
      .orderBy('user.userId').getRawMany();
  }
}

import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { User } from './entities/user.entity';
import { EditUserDetailsDto } from './dto/edit-user-details.dto';

@Injectable()
export class UsersService {
  constructor(
    @InjectRepository(User)
    private userRepo: Repository<User>
  ) {}

  async editUserDetails(dto: EditUserDetailsDto, userId: number) {
    await this.userRepo.update({ userId }, {
      ...(dto.username !== undefined && {
        username: dto.username
      }),
      ...(dto.phoneNumber !== undefined && {
        phoneNumber: dto.phoneNumber
      }),
    });

    const user = await this.userRepo.findOneByOrFail({ userId });
    return { user: { userId,
      email: user.email,
      role: user.role.roleName,
      username: user.username,
      phoneNumber: user.phoneNumber,
    }, message: 'User Details Updated Successfully'
    }
  }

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

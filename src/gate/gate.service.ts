import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { CreateGateDto } from './dto/create-gate.dto';
import { UpdateGateDto } from './dto/update-gate.dto';
import { Gate } from './entities/gate.entity';
import { Stage } from '@/stage/entities/stage.entity';
import { User } from '@/users/entities/user.entity';

@Injectable()
export class GateService {
  constructor(
    @InjectRepository(Gate)
    private readonly gateRepo: Repository<Gate>,

    @InjectRepository(Stage)
    private readonly stageRepo: Repository<Stage>,

    @InjectRepository(User)
    private readonly userRepo: Repository<User>,
  ) {}

  async create(createGateDto: CreateGateDto, userId: number) {
    const stage = await this.stageRepo.findOne({
      where: { stageId: createGateDto.stageId, isDeleted: false }
    });
    if (!stage) {
      throw new NotFoundException('Stage not found');
    }

    const gate = this.gateRepo.create({
      gateName: createGateDto.gateName,
      decisionMaker: createGateDto.decisionMaker,
      stageId: stage.stageId,
      runbookId: stage.runbookId,
      createdById: userId,
    });

    return await this.gateRepo.save(gate);
  }

  async findAll(userId: number) {
    const gates = await this.gateRepo.find({
      where: { createdById: userId, isDeleted: false },
      order: { gateId: 'ASC' },
    });
    return gates;
  }

  async findOne(id: number, userId: number) {
    const gate = await this.gateRepo.findOne({
      where: { gateId: id, createdById: userId, isDeleted: false },
    });

    if (!gate) {
      throw new NotFoundException('Gate not found');
    }
    return gate;
  }

  async update(id: number, updateGateDto: UpdateGateDto, userId: number) {
    const gate = await this.findOne(id, userId);

    if (updateGateDto.stageId) {
      const stage = await this.stageRepo.findOne({
        where: { stageId: updateGateDto.stageId, isDeleted: false }
      });

      if (!stage) {
        throw new NotFoundException('Stage not found');
      }
      gate.stageId = stage.stageId;
      gate.runbookId = stage.runbookId;
    }

    if (updateGateDto.assignedToId) {
      const assignedUser = await this.userRepo.findOne({
        where: { userId: updateGateDto.assignedToId }
      });

      if (!assignedUser) {
        throw new NotFoundException('Assigned user not found');
      }
      gate.assignedToId = assignedUser.userId;
    }

    Object.assign(gate, {
      gateName: updateGateDto.gateName ?? gate.gateName,
      decisionMaker: updateGateDto.decisionMaker ?? gate.decisionMaker,
      approved: updateGateDto.approved ?? gate.approved,
      modifiedById: userId,
    });

    return await this.gateRepo.save(gate);
  }

  async remove(id: number, userId: number) {
    const gate = await this.findOne(id, userId);
    gate.modifiedById = userId;
    gate.isDeleted = true;
    await this.gateRepo.save(gate);
    return this.gateRepo.softRemove(gate);
  }
}

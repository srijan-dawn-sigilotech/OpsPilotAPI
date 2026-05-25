import { Injectable, NotFoundException, UnauthorizedException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { CreateGateDto } from './dto/create-gate.dto';
import { UpdateGateDto } from './dto/update-gate.dto';
import { Gate } from './entities/gate.entity';
import { Stage } from '@/stage/entities/stage.entity';
import { User } from '@/users/entities/user.entity';
import { FilterGateDto } from './dto/filter-gate.dto';
import { ActivityLogService } from '@/activity-log/activity-log.service';
import { ActivityAction } from '@/enums/activity-action.enum';



@Injectable()
export class GateService {
  constructor(
    @InjectRepository(Gate)
    private readonly gateRepo: Repository<Gate>,

    @InjectRepository(Stage)
    private readonly stageRepo: Repository<Stage>,

    @InjectRepository(User)
    private readonly userRepo: Repository<User>,
    private readonly activityLogService: ActivityLogService,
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

    const savedGate = await this.gateRepo.save(gate);

    this.activityLogService.log({
      runbookId: gate.runbookId,
      entityId: gate.gateId,
      entityName: gate.gateName,
      action: ActivityAction.GATE_CREATED,
      message: `Gate **${gate.gateName}** was Created`,
      performedById: userId,
      metadata: { gate },
    });

    return savedGate;
  }



  async filter(filterGateDto: FilterGateDto, userId: number) {
    const qb = this.gateRepo.createQueryBuilder('gate')
      .leftJoin('gate.runbook', 'runbook')
      .leftJoin('gate.stage', 'stage')
      .leftJoin('gate.assignedTo', 'assignedTo')
      .leftJoin('gate.createdBy', 'createdBy')
      .leftJoin('gate.modifiedBy', 'modifiedBy')
      .where('gate.isDeleted = false')
      .andWhere('gate.createdById = :userId', { userId })
      .andWhere('gate.runbookId = :runbookId', { runbookId: filterGateDto.runbookId});

    const filterMap: Record<string, string> = {
      runbookId: 'gate.runbookId',
      stageId: 'gate.stageId',
      assignedToId: 'gate.assignedToId',
      gateStatus: 'gate.gateStatus',
    };

    Object.entries(filterGateDto).forEach(([key, value]) => {
      if (!value) return;
      qb.andWhere(`${filterMap[key]} = :${key}`, { [key]: value });
    });
    return qb.orderBy('gate.gateId', 'ASC').getMany();
  }



  async findOne(gateId: number) {
    const gate = await this.gateRepo.findOneBy({ gateId });
    if (!gate) {
      throw new NotFoundException('Gate not found');
    }
    return gate;
  }



  async assignGate(gateId: number, userId: number, assigneeId: number) {
    const gate = await this.gateRepo.findOneBy({ gateId, createdById: userId});
    if (!gate) {
      throw new NotFoundException('Gate not found');
    }

    const assignee = await this.userRepo.findOneBy({ userId: assigneeId });
    if (!assignee) {
      throw new NotFoundException('Assignee not found');
    }

    gate.assignedToId = assigneeId;
    gate.modifiedById = userId;
    const savedGate = await this.gateRepo.save(gate);

    await this.activityLogService.log({
      runbookId: gate.runbookId,
      entityId: gate.gateId,
      entityName: gate.gateName,
      action: ActivityAction.GATE_ASSIGNED_TO_USER,
      message: `Gate **${gate.gateName}** was Assigned to ${assignee.username}`,
      performedById: userId,
      metadata: { savedGate },
    });

    return savedGate;
  }



  async update(gateId: number, updateGateDto: UpdateGateDto, userId: number) {
    const gate = await this.findOne(gateId);
    if (gate.createdById !== userId) {
      throw new UnauthorizedException('You did not create this gate.')
    }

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
      gateStatus: updateGateDto.gateStatus ?? gate.gateStatus,
      modifiedById: userId,
    });
    const savedGate = await this.gateRepo.save(gate);

    this.activityLogService.log({
      runbookId: gate.runbookId,
      entityId: gate.gateId,
      entityName: gate.gateName,
      action: ActivityAction.GATE_UPDATED,
      message: `Gate **${gate.gateName}** was Updated`,
      performedById: userId,
      metadata: { gate },
    });

    return savedGate;
  }



  async remove(gateId: number, userId: number) {
    const gate = await this.findOne(gateId);
    if (gate.createdById !== userId) {
      throw new UnauthorizedException('You did not create this gate.')
    }

    gate.modifiedById = userId;
    gate.isDeleted = true;
    await this.gateRepo.save(gate);

    this.activityLogService.log({
      runbookId: gate.runbookId,
      entityId: gate.gateId,
      entityName: gate.gateName,
      action: ActivityAction.GATE_DELETED,
      message: `Gate **${gate.gateName}** was Deleted`,
      performedById: userId,
      metadata: { gate },
    });

    return this.gateRepo.softRemove(gate);
  }
}

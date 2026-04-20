import { Entity, PrimaryGeneratedColumn, Column, ManyToOne, JoinColumn, Index, 
  CreateDateColumn, UpdateDateColumn, DeleteDateColumn, OneToMany } from 'typeorm';
import { User } from '@/users/entities/user.entity';
import { StageStatus } from './stage-status.entity';
import { Runbook } from '@/runbook/entities/runbook.entity';
import { Task } from '@/task/entities/task.entity';
import { Gate } from '@/gate/entities/gate.entity';
import { SimStatus } from '@/enums/simulation-status.enum';

@Entity('stages')
export class Stage {
  @PrimaryGeneratedColumn()
  stageId: number;

  @Column()
  stageName: string;

  @Column({ nullable: true })
  stageDescription: string;

  @ManyToOne(() => Runbook, (runbook) => runbook.stages, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'runbookId' })
  runbook: Runbook;

  @Column()
  @Index('idx_stages_runbookId')
  runbookId: number;

  @ManyToOne(() => StageStatus, (status) => status.stages, { eager: true })
  @JoinColumn({ name: 'stageStatusId' })
  stageStatus: StageStatus;

  @Column()
  @Index('idx_stages_stageStatusId')
  stageStatusId: number;

  @Column({ type: 'enum', enum: SimStatus, default: SimStatus.LOCKED })
  simStatus: SimStatus;

  @ManyToOne(() => User, (user) => user.stages)
  @JoinColumn({ name: 'createdById' })
  createdBy: User;

  @Column()
  @Index('idx_stages_createdById')
  createdById: number;

  @CreateDateColumn()
  createdAt: Date;

  @ManyToOne(() => User, (user) => user.stages, { nullable: true })
  @JoinColumn({ name: 'modifiedById' })
  modifiedBy: User;

  @Column({ nullable: true })
  @Index('idx_stages_modifiedById')
  modifiedById: number;

  @UpdateDateColumn()
  modifiedAt: Date;

  @Column({ default: false })
  isDeleted: boolean;

  @DeleteDateColumn()
  deletedAt: Date;

  @OneToMany(() => Task, (task) => task.stage, { cascade: ['soft-remove'] })
  tasks: Task[];

  @OneToMany(() => Gate, (gate) => gate.stage, { cascade: ['soft-remove'] })
  gates: Gate[];
}

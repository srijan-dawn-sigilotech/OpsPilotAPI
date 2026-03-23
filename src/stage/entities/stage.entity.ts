import { Entity, PrimaryGeneratedColumn, Column, ManyToOne, JoinColumn, Index, 
  CreateDateColumn, UpdateDateColumn, DeleteDateColumn } from 'typeorm';
import { User } from '@/users/entities/user.entity';
import { StageStatus } from './stage-status.entity';
import { Runbook } from '@/runbook/entities/runbook.entity';

@Entity('stages')
export class Stage {
  @PrimaryGeneratedColumn()
  stageId: number;

  @Column()
  stageName: string;

  @Column({ nullable: true })
  stageDescription: string;

  // 🔗 Runbook
  @ManyToOne(() => Runbook, (runbook) => runbook.stages, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'runbookId' })
  runbook: Runbook;

  @Column()
  @Index('idx_stages_runbookId')
  runbookId: number;

  // 🔗 Status
  @ManyToOne(() => StageStatus, (status) => status.stages, { eager: true })
  @JoinColumn({ name: 'stageStatusId' })
  stageStatus: StageStatus;

  @Column()
  @Index('idx_stages_stageStatusId')
  stageStatusId: number;

  // 👤 Created By
  @ManyToOne(() => User, (user) => user.stages)
  @JoinColumn({ name: 'createdBy' })
  createdBy: User;

  @Column()
  @Index('idx_stages_createdBy')
  createdById: number;

  @CreateDateColumn()
  createdAt: Date;

  // 👤 Modified By
  @ManyToOne(() => User, (user) => user.stages, { nullable: true })
  @JoinColumn({ name: 'modifiedBy' })
  modifiedBy: User;

  @Column({ nullable: true })
  @Index('idx_stages_modifiedBy')
  modifiedById: number;

  @UpdateDateColumn()
  modifiedAt: Date;

  // 🗑️ Soft delete
  @Column({ default: false })
  isDeleted: boolean;

  @DeleteDateColumn()
  deletedAt: Date;
}

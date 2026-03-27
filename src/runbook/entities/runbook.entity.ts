import { Entity, PrimaryGeneratedColumn, Column, ManyToOne, JoinColumn, Index, 
  CreateDateColumn, UpdateDateColumn, DeleteDateColumn, OneToMany, } from 'typeorm';
import { User } from '@/users/entities/user.entity';
import { RunbookStatus } from './runbook-status.entity';
import { Stage } from '@/stage/entities/stage.entity';

@Entity('runbooks')
export class Runbook {
  @PrimaryGeneratedColumn()
  runbookId: number;

  @Column()
  runbookName: string;

  @Column({ nullable: true })
  runbookDescription: string;

  // 🔗 Status
  @ManyToOne(() => RunbookStatus, (status) => status.runbooks, { eager: true })
  @JoinColumn({ name: 'runbookStatusId' })
  runbookStatus: RunbookStatus;

  @Column()
  @Index('idx_runbooks_runbookStatus')
  runbookStatusId: number;

  // 👤 Created By
  @ManyToOne(() => User, (user) => user.runbooks)
  @JoinColumn({ name: 'createdById' })
  createdBy: User;

  @Column()
  @Index('idx_runbooks_createdBy')
  createdById: number;

  @CreateDateColumn()
  createdAt: Date;

  // 👤 Modified By
  @ManyToOne(() => User, (user) => user.runbooks, { nullable: true })
  @JoinColumn({ name: 'modifiedById' })
  modifiedBy: User;

  @Column({ nullable: true })
  @Index('idx_runbooks_modifiedBy')
  modifiedById: number;

  @UpdateDateColumn()
  modifiedAt: Date;

  // 🗑️ Soft delete
  @Column({ default: false })
  isDeleted: boolean;

  @DeleteDateColumn()
  deletedAt: Date;

  @Column({ type: 'date', nullable: true })
  startDate: Date;

  @Column({ type: 'date', nullable: true })
  estimatedEndDate: Date;

  @Column({ type: 'date', nullable: true })
  endDate: Date;

  // 🔗 Stage
  @OneToMany(() => Stage, (stage) => stage.runbook, { cascade: ['soft-remove'] })
  stages: Stage[];
}

import { Entity, PrimaryGeneratedColumn, Column, ManyToOne, JoinColumn, Index, 
  CreateDateColumn, UpdateDateColumn, DeleteDateColumn, } from 'typeorm';
import { User } from '@/users/entities/user.entity';
import { RunbookStatus } from './runbook-status.entity';

@Entity('runbooks')
export class Runbook {
  @PrimaryGeneratedColumn()
  runbookId: number;

  @Column()
  runbookName: string;

  @Column({ nullable: true })
  runbookDescription: string;

  @ManyToOne(() => RunbookStatus, (status) => status.runbooks, { eager: true })
  @JoinColumn({ name: 'runbookStatusId' })
  @Index('idx_runbooks_runbookStatus')
  runbookStatus: RunbookStatus;

  @ManyToOne(() => User, (user) => user.runbooks)
  @JoinColumn({ name: 'createdBy' })
  @Index('idx_runbooks_createdBy')
  createdBy: User;

  @CreateDateColumn()
  createdAt: Date;

  @ManyToOne(() => User, (user) => user.runbooks)
  @JoinColumn({ name: 'modifiedBy' })
  @Index('idx_runbooks_modifiedBy')
  modifiedBy: User;

  @UpdateDateColumn()
  modifiedAt: Date;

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
}

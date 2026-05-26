import { Entity, PrimaryGeneratedColumn, Column, ManyToOne, JoinColumn, Index, 
  CreateDateColumn, UpdateDateColumn, DeleteDateColumn, OneToMany } from 'typeorm';
import { User } from '@/users/entities/user.entity';
import { RunbookStatus } from './runbook-status.entity';
import { Stage } from '@/stage/entities/stage.entity';
import { Task } from '@/task/entities/task.entity';
import { Gate } from '@/gate/entities/gate.entity';
import { Notifications } from '@/notifications/entities/notifications.entity';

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
  runbookStatus: RunbookStatus;

  @Column()
  @Index('idx_runbooks_runbookStatusId')
  runbookStatusId: number;

  @ManyToOne(() => User, (user) => user.runbooks)
  @JoinColumn({ name: 'createdById' })
  createdBy: User;

  @Column()
  @Index('idx_runbooks_createdById')
  createdById: number;

  @CreateDateColumn()
  createdAt: Date;

  @ManyToOne(() => User, (user) => user.runbooks, { nullable: true })
  @JoinColumn({ name: 'modifiedById' })
  modifiedBy: User;

  @Column({ nullable: true })
  @Index('idx_runbooks_modifiedById')
  modifiedById: number;

  @UpdateDateColumn()
  modifiedAt: Date;

  @Column({ default: false })
  isDeleted: boolean;

  @DeleteDateColumn()
  deletedAt: Date;

  @Column({ type: 'timestamp', nullable: true })
  startDate: Date;

  @Column({ type: 'timestamp', nullable: true })
  endDate: Date;

  @Column({ type: 'boolean', default: false })
  isSimulating: boolean;

  @Column({ type: 'boolean', default: false })
  executionPaused: boolean;

  @OneToMany(() => Stage, (stage) => stage.runbook, { cascade: ['soft-remove'] })
  stages: Stage[];

  @OneToMany(() => Task, (task) => task.runbook, { cascade: ['soft-remove'] })
  tasks: Task[];

  @OneToMany(() => Gate, (gate) => gate.runbook, { cascade: ['soft-remove'] })
  gates: Gate[];

  @OneToMany(() => Notifications, (notification) => notification.runbook)
  notifications: Notifications[];
}

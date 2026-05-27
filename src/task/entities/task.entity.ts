import { Entity, PrimaryGeneratedColumn, Column, ManyToOne, JoinColumn, Index,
  CreateDateColumn, UpdateDateColumn, DeleteDateColumn, OneToMany } from 'typeorm';
import { Runbook } from '../../runbook/entities/runbook.entity';
import { Stage } from '../../stage/entities/stage.entity';
import { TaskStatus } from './task-status.entity';
import { Dependency } from './dependency.entity';
import { User } from '../../users/entities/user.entity';
import { SimStatus } from '@/enums/simulation-status.enum';
import { Notifications } from '@/notifications/entities/notifications.entity';

@Entity('tasks')
export class Task {
  @PrimaryGeneratedColumn()
  taskId: number;

  @Column()
  taskName: string;

  @Column({ nullable: true })
  description: string;

  @Column({ nullable: true })
  department: string;

  @ManyToOne(() => Runbook, (runbook) => runbook.tasks, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'runbookId' })
  runbook: Runbook;

  @Column()
  @Index('idx_tasks_runbookId')
  runbookId: number;

  @ManyToOne(() => Stage, (stage) => stage.tasks, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'stageId' })
  stage: Stage;

  @Column()
  @Index('idx_tasks_stageId')
  stageId: number;

  @ManyToOne(() => TaskStatus, (status) => status.tasks, { eager: true })
  @JoinColumn({ name: 'taskStatusId' })
  taskStatus: TaskStatus;

  @Column()
  @Index('idx_tasks_taskStatusId')
  taskStatusId: number;

  @ManyToOne(() => User, (user) => user.tasks, { nullable: true })
  @JoinColumn({ name: 'assignedToId' })
  assignedTo: User | null;

  @Column({ nullable: true })
  @Index('idx_tasks_assignedToId')
  assignedToId: number | null;

  @Column({ type: 'int', nullable: true })
  estimatedDuration: number | null;

  @Column({ type: 'int', nullable: true })
  actualDuration: number | null;

  @Column({ type: 'timestamp', nullable: true })
  startTime: Date | null;

  @Column({ type: 'timestamp', nullable: true })
  endTime: Date | null;

  @ManyToOne(() => Dependency, (dependency) => dependency.tasks, 
    { nullable: true, eager: true })
  @JoinColumn({ name: 'dependencyId' })
  dependency: Dependency | null;

  @Column({ nullable: true })
  @Index('idx_tasks_dependencyId')
  dependencyId: number | null;

  @ManyToOne(() => Task, (task) => task.dependentTasks,
    { nullable: true, onDelete: 'SET NULL' })
  @JoinColumn({ name: 'dependencyTaskId' })
  dependencyTask: Task | null;

  @Column({ nullable: true })
  dependencyTaskId: number | null;

  @OneToMany(() => Task, (task) => task.dependencyTask)
  dependentTasks: Task[];

  @Column({ type: 'enum', enum: SimStatus, default: SimStatus.LOCKED })
  simStatus: SimStatus;

  @Column({ type: 'text', nullable: true })
  simFeedback: string | null;

  @Column({ type: 'timestamp', nullable: true })
  simCompletedAt: Date | null;

  @Column('int', { array: true, nullable: true })
  attachments: number[];

  @Column({ nullable: true })
  desiredOutput: string;

  @Column({ nullable: true })
  feedbackOutput: string;

  @Column('int', { array: true, nullable: true })
  attachmentOutput: number[];

  @ManyToOne(() => User, (user) => user.tasks)
  @JoinColumn({ name: 'createdById' })
  createdBy: User;

  @Column()
  @Index('idx_tasks_createdById')
  createdById: number;

  @CreateDateColumn()
  createdAt: Date;

  @ManyToOne(() => User, (user) => user.tasks, { nullable: true })
  @JoinColumn({ name: 'modifiedById' })
  modifiedBy: User;

  @Column({ nullable: true })
  @Index('idx_tasks_modifiedById')
  modifiedById: number;

  @UpdateDateColumn()
  modifiedAt: Date;

  @Column({ default: false })
  isDeleted: boolean;

  @DeleteDateColumn()
  deletedAt: Date;

  @OneToMany(() => Notifications, (notification) => notification.task)
  notifications: Notifications[];
}

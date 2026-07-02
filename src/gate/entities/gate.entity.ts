import { Column, CreateDateColumn, DeleteDateColumn, Entity, Index, JoinColumn, 
  ManyToOne, OneToMany, PrimaryGeneratedColumn, UpdateDateColumn } from 'typeorm';
import { Runbook } from '@/runbook/entities/runbook.entity';
import { Stage } from '@/stage/entities/stage.entity';
import { User } from '@/users/entities/user.entity';
import { GateSimStatus } from '@/enums/simulation-status.enum';
import { GateStatus } from '@/enums/gate-status.enum';
import { Notifications } from '@/notifications/entities/notifications.entity';

@Entity('gates')
export class Gate {
  @PrimaryGeneratedColumn()
  gateId: number;

  @Column()
  gateName: string;

  @Column({ nullable: true })
  decisionMaker: string;

  @Column({ type: 'timestamp', nullable: true })
  completedAt: Date | null;

  @Column({ type: 'enum', enum: GateStatus, default: GateStatus.LOCKED })
  gateStatus: GateStatus;

  @Column({ type: 'enum', enum: GateSimStatus, default: GateSimStatus.LOCKED })
  simStatus: GateSimStatus;

  @ManyToOne(() => Runbook, (runbook) => runbook.gates, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'runbookId' })
  runbook: Runbook;

  @Column()
  @Index('idx_gates_runbookId')
  runbookId: number;

  @ManyToOne(() => Stage, (stage) => stage.gates, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'stageId' })
  stage: Stage;

  @Column()
  @Index('idx_gates_stageId')
  stageId: number;

  @ManyToOne(() => User, (user) => user.assignedGates, { nullable: true })
  @JoinColumn({ name: 'assignedToId' })
  assignedTo: User;

  @Column({ nullable: true })
  @Index('idx_gates_assignedToId')
  assignedToId: number;

  @ManyToOne(() => User, (user) => user.gates)
  @JoinColumn({ name: 'createdById' })
  createdBy: User;

  @Column()
  @Index('idx_gates_createdById')
  createdById: number;

  @CreateDateColumn()
  createdAt: Date;

  @ManyToOne(() => User, (user) => user.gates, { nullable: true })
  @JoinColumn({ name: 'modifiedById' })
  modifiedBy: User;

  @Column({ nullable: true })
  @Index('idx_gates_modifiedById')
  modifiedById: number;

  @UpdateDateColumn()
  modifiedAt: Date;

  @Column({ default: false })
  isDeleted: boolean;

  @DeleteDateColumn()
  deletedAt: Date;

  @OneToMany(() => Notifications, (notification) => notification.gate)
  notifications: Notifications[];
}

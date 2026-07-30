import { Entity, Index, Column, JoinColumn, OneToMany, ManyToOne, 
  PrimaryGeneratedColumn, CreateDateColumn, DeleteDateColumn } from 'typeorm';
import { Role } from '@/roles/entities/role.entity';
import { Company } from '@/company/entities/company.entity';
import { Runbook } from '@/runbook/entities/runbook.entity';
import { Stage } from '@/stage/entities/stage.entity';
import { Task } from '@/task/entities/task.entity';
import { Gate } from '@/gate/entities/gate.entity';
import { Attachments } from '@/attachments/entities/attachments.entity';
import { NotificationRecipients } from '@/notifications/entities/notification-recipients.entity';
import { AiUsage } from '@/ai/entities/ai-usage.entity';

@Entity('users')
export class User {
  @PrimaryGeneratedColumn()
  userId: number;

  @Column({ unique: true })
  email: string;

  @Column({ nullable: true })
  password: string;

  @Column({ default: true })
  isTempPass: boolean;

  @Column()
  username: string;

  @Column({ type: 'varchar', length: 2, nullable: true })
  countryCode: string | null;

  @Column({ type: 'varchar', length: 20, nullable: true })
  phoneNumber: string | null;

  @ManyToOne(() => Role, (role) => role.users, { eager: true })
  @JoinColumn({ name: 'roleId' })
  role: Role;

  @Column({ default: 0 })
  unreadNotificationCount: number;

  @Column({ type: 'varchar', length: 255, nullable: true })
  refreshToken: string | null;

  @Column({ type: 'timestamp', nullable: true })
  refreshExpiresAt: Date | null;

  @CreateDateColumn()
  createdAt: Date;

  @Column({ default: false })
  isDeleted: boolean;

  @DeleteDateColumn()
  deletedAt: Date;

  @ManyToOne(() => Company, (company) => company.users, { eager: true })
  @JoinColumn({ name: 'companyId' })
  @Index('idx_users_companyId')
  company: Company;

  @OneToMany(() => Runbook, (runbook) => runbook.createdBy)
  runbooks: Runbook[];

  @OneToMany(() => Stage, (stage) => stage.createdBy)
  stages: Stage[];

  @OneToMany(() => Task, (task) => task.createdBy)
  tasks: Task[];

  @OneToMany(() => Gate, (gate) => gate.createdBy)
  gates: Gate[];

  @OneToMany(() => Task, (task) => task.assignedTo)
  assignedTasks: Task[];

  @OneToMany(() => Gate, (gate) => gate.assignedTo)
  assignedGates: Gate[];

  @OneToMany(() => Attachments, (attachments) => attachments.uploadedBy)
  filesUploaded: Attachments[];

  @OneToMany(() => NotificationRecipients, (recipient) => recipient.user)
  recipients: NotificationRecipients[];

  @OneToMany(() => AiUsage, aiUsage => aiUsage.user)
  aiUsages: AiUsage[];
}

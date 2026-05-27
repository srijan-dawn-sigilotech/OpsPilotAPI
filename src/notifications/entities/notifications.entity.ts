import { Column, CreateDateColumn, Entity, Index, JoinColumn, 
  ManyToOne, OneToMany, PrimaryGeneratedColumn } from 'typeorm';
import { Runbook } from '@/runbook/entities/runbook.entity';
import { Task } from '@/task/entities/task.entity';
import { Gate } from '@/gate/entities/gate.entity';
import { NotificationRecipients } from './notification-recipients.entity';
import { NotificationCategories } from '@/enums/notification-categories.enum';

@Entity('notifications')
@Index(['runbookId', 'category', 'notifiedAt'])
export class Notifications {
  @PrimaryGeneratedColumn()
  notificationId: number;

  @Column({type: 'enum', enum: NotificationCategories})
  category: NotificationCategories;

  @Column()
  runbookId: number;

  @ManyToOne(() => Runbook, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'runbookId' })
  runbook: Runbook;

  @Column({ nullable: true })
  taskId?: number;

  @ManyToOne(() => Task, { nullable: true, onDelete: 'CASCADE' })
  @JoinColumn({ name: 'taskId' })
  task?: Task;

  @Column({ nullable: true })
  gateId?: number;

  @ManyToOne(() => Gate, { nullable: true, onDelete: 'CASCADE' })
  @JoinColumn({ name: 'gateId' })
  gate?: Gate;

  @Column()
  title: string;

  @Column()
  message: string;

  @OneToMany(() => NotificationRecipients, recipient => recipient.notification)
  recipients: NotificationRecipients[];

  @CreateDateColumn()
  notifiedAt: Date;
}

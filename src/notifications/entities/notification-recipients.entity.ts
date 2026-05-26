import { Column, Entity, Index, JoinColumn, ManyToOne, 
  DeleteDateColumn, PrimaryGeneratedColumn } from 'typeorm';
import { Notifications } from './notifications.entity';
import { User } from '@/users/entities/user.entity';

@Entity('notification_recipients')
@Index(['notificationId', 'userId', 'isPopped', 'isRead', 'isDeleted'])
export class NotificationRecipients {
  @PrimaryGeneratedColumn()
  nr_id: number;

  @Column()
  notificationId: number;

  @ManyToOne(() => Notifications, (notification) => 
    notification.recipients, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'notificationId' })
  notification: Notifications;

  @Column()
  userId: number;

  @ManyToOne(() => User, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'userId' })
  user: User;

  @Column({ default: false })
  isPopped: boolean;

  @Column({ default: false })
  isRead: boolean;

  @Column({ type: 'timestamp', nullable: true })
  readAt?: Date;

  @Column({ default: false })
  isDeleted: boolean;

  @DeleteDateColumn()
  deletedAt: Date;
}

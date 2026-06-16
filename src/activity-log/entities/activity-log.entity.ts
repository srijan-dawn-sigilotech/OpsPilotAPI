import { ActivityAction } from '@/enums/activity-action.enum';
import { Entity, PrimaryGeneratedColumn, Column, Index, CreateDateColumn } from 'typeorm';

@Entity('activity_log')
export class ActivityLog {
  @PrimaryGeneratedColumn()
  activityLogId: number;

  @Column()
  @Index('idx_activity_log_runbookId')
  runbookId: number;

  @Column()
  entityId: number;

  @Column()
  entityName: string;

  @Column()
  action: ActivityAction;

  @Column()
  message: string;

  @Column({ type: 'jsonb', nullable: true })
  metadata: Record<string, any>;

  @Column()
  performedBy: string;

  @Column()
  performedById: number;

  @CreateDateColumn()
  performedAt: Date;
}

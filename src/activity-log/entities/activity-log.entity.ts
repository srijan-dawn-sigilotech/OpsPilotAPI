import { Entity, PrimaryGeneratedColumn, Column, CreateDateColumn } from 'typeorm';
import { ActivityModule } from '@/enums/activity-module.enum';
import { ActivityAction } from '@/enums/activity-action.enum';
import { ActivitySummary } from '@/enums/activity-summary.enum';

@Entity('activity_logs')
export class ActivityLog {
    @PrimaryGeneratedColumn()
    activityLogId: number;

    @Column({ type: 'enum', enum: ActivityModule })
    module: ActivityModule;

    @Column()
    entityId: number;

    @Column({ type: 'enum', enum: ActivityAction })
    action: ActivityAction;

    @Column({ type: 'enum', enum: ActivitySummary })
    activitySummary: ActivitySummary;

    @Column()
    changedBy: string;

    @CreateDateColumn()
    changedAt: Date;

    @Column({ type: 'jsonb', nullable: true })
    metadata: Record<string, any>;
}
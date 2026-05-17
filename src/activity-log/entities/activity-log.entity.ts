import { Entity, PrimaryGeneratedColumn, Column, Index, CreateDateColumn } from 'typeorm';

@Entity('activity_log')
export class ActivityLog {
  @PrimaryGeneratedColumn()
  id: number;

  @Column()
  @Index('idx_activity_log_runbookId')
  runbookId: number;

  @Column()
  entityId: number;

  @Column()
  entityName: string;

  @Column()
  entityType: string;

  @Column()
  action: string;

  @Column()
  message: string;

  @Column({ type: 'jsonb', nullable: true })
  metadata: Record<string, any>;

  @Column()
  performedBy: string;  // name

  @CreateDateColumn()
  performedAt: Date;
}
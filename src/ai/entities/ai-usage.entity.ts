import { Column, Entity, Index, JoinColumn, ManyToOne,
  PrimaryGeneratedColumn, UpdateDateColumn } from 'typeorm';
import { User } from '@/users/entities/user.entity';

@Entity('ai_usage')
@Index(['userId', 'usageDate'], { unique: true })
export class AiUsage {
  @PrimaryGeneratedColumn()
  aiUsageId: number;

  @ManyToOne(() => User, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'userId' })
  user: User;

  @Column()
  userId: number;

  @Column({ type: 'date' })
  usageDate: string;

  @Column({ default: 0 })
  requestCount: number;

  @UpdateDateColumn()
  lastUsedAt: Date;
}

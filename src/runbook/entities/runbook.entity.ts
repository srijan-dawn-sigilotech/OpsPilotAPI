import { Entity, PrimaryGeneratedColumn, Column, ManyToOne, JoinColumn } from 'typeorm';
import { User } from '@/users/entities/user.entity';

@Entity('runbook')
export class Runbook {
    @PrimaryGeneratedColumn()
    id: number;

    @Column()
    runbookName: string;

    @Column('text')
    description: string;

    @Column({ type: 'timestamp' })
    startDate: Date;

    @Column({ type: 'timestamp' })
    estimatedEndDate: Date;

    @ManyToOne(() => User, (user) => user.runbooks, { eager: false })
    @JoinColumn({ name: 'createdBy' })
    createdBy: User;
}

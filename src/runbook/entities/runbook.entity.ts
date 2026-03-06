import { Entity, PrimaryGeneratedColumn, Column, ManyToOne, JoinColumn } from 'typeorm';
import { User } from '@/users/entities/user.entity';

@Entity('runbooks')
export class Runbook {
    @PrimaryGeneratedColumn()
    runbookId: number;

    @Column()
    runbookName: string;

    @Column('text')
    description: string;

    @Column({ type: 'date' })
    startDate: Date;

    @Column({ type: 'date' })
    estimatedEndDate: Date;

    @ManyToOne(() => User, (user) => user.runbooks, { eager: false })
    @JoinColumn({ name: 'createdBy' })
    createdBy: User;
}

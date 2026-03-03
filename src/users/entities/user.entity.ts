import { Entity, PrimaryGeneratedColumn, Column, CreateDateColumn, OneToMany } from 'typeorm';
import { Role } from '@/enums/role.enum';
import { Runbook } from '@/runbook/entities/runbook.entity'

@Entity('user')
export class User {
    @PrimaryGeneratedColumn()
    id: number;

    @Column({ unique: true })
    email: string;

    @Column({ select: false })
    password: string;

    @Column()
    name: string;

    @Column({
        type: 'enum',
        enum: Role,
        array: true,
        default: [Role.VIEWER],
    })
    roles: Role[];

    @CreateDateColumn()
    createdAt: Date;

    @OneToMany(() => Runbook, (runbook) => runbook.createdBy)
    runbooks: Runbook[];
}
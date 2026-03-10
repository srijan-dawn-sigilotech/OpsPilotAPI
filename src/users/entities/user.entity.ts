import { Entity, PrimaryGeneratedColumn, Column, CreateDateColumn, OneToMany } from 'typeorm';
import { Role } from '@/enums/role.enum';
import { Runbook } from '@/runbook/entities/runbook.entity'

@Entity('users')
export class User {
    @PrimaryGeneratedColumn()
    userId: number;

    @Column({ unique: true })
    email: string;

    @Column()
    password: string;

    @Column()
    username: string;

    @Column({
        type: 'enum',
        enum: Role,
        default: Role.OPERATOR,
        // array: true,
        // default: [Role.VIEWER],
    })
    // roles: Role[];
    role: Role;

    @CreateDateColumn()
    createdAt: Date;

    @OneToMany(() => Runbook, (runbook) => runbook.createdBy)
    runbooks: Runbook[];
}

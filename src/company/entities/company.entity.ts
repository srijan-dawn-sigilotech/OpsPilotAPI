import { User } from '@/users/entities/user.entity';
import { Entity, PrimaryGeneratedColumn, Column, CreateDateColumn, OneToMany } from 'typeorm';

@Entity('companies')
export class Company {

    @PrimaryGeneratedColumn()
    companyId: number;

    @Column({ unique: true })
    companyName: string;

    @Column({ unique: true })
    adminEmail: string;

    @Column()
    adminPassword: string;

    @Column()
    description: string;

    @CreateDateColumn()
    createdAt: Date;

    @OneToMany(() => User, (user) => user.company)
    users: User[];
}
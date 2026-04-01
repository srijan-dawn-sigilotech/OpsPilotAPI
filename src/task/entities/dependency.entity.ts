import { Entity, PrimaryGeneratedColumn, Column, OneToMany } from 'typeorm';
import { Task } from './task.entity';

@Entity('dependency')
export class Dependency {
  @PrimaryGeneratedColumn()
  dependencyId: number;

  @Column({ unique: true })
  dependencyName: string;

  @OneToMany(() => Task, (task) => task.dependency)
  tasks: Task[];
}
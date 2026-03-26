import { Entity, PrimaryGeneratedColumn, Column, OneToMany } from 'typeorm';
import { Task } from './task.entity';

@Entity('task_status')
export class TaskStatus {
  @PrimaryGeneratedColumn()
  statusId: number;

  @Column({ unique: true })
  statusName: string;

  @OneToMany(() => Task, (task) => task.taskStatus)
  tasks: Task[];
}
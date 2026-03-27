import { Entity, PrimaryGeneratedColumn, Column, OneToMany } from 'typeorm';
import { Stage } from './stage.entity';

@Entity('stage_status')
export class StageStatus {
  @PrimaryGeneratedColumn()
  statusId: number;

  @Column({ unique: true })
  statusName: string;

  @OneToMany(() => Stage, (stage) => stage.stageStatus)
  stages: Stage[];
}
import { Entity, PrimaryGeneratedColumn, Column, OneToMany } from 'typeorm';
import { Runbook } from './runbook.entity';

@Entity('runbook_status')
export class RunbookStatus {
  @PrimaryGeneratedColumn()
  statusId: number;

  @Column({ unique: true })
  statusName: string;

  @OneToMany(() => Runbook, (runbook) => runbook.runbookStatus)
  runbooks: Runbook[];
}
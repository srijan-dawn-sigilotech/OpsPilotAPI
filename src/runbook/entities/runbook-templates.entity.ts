import { Entity, JoinColumn, OneToOne, PrimaryColumn } from 'typeorm';
import { Runbook } from "./runbook.entity";

@Entity('runbook_templates')
export class RunbookTemplates {
    @PrimaryColumn()
    runbookId: number;

    @OneToOne(() => Runbook, { onDelete: 'CASCADE' })
    @JoinColumn({ name: 'runbookId' })
    runbook: Runbook;
}
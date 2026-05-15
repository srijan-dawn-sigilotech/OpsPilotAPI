import { CreateDateColumn, Column, Entity, Index, PrimaryGeneratedColumn, JoinColumn, ManyToOne } from 'typeorm';
import { AttachmentsEntityType } from '@/enums/attachments-entity-type.enum';
import { Company } from '@/company/entities/company.entity';
import { User } from '@/users/entities/user.entity';

@Entity('attachments')
export class Attachments {
  @PrimaryGeneratedColumn()
  fileId: number;

  @Column()
  fileName: string;

  @Column()
  blobPath: string;

  @Column()
  mimeType: string;

  @Column({ type: 'bigint' })
  size: number;

  @ManyToOne(() => Company, (company) => company.attachments)
  @JoinColumn({ name: 'tenantId' })
  tenant: Company;

  @Column()
  @Index('idx_attachments_tenantId')
  tenantId: number;

  @Column({ type: 'enum', enum: AttachmentsEntityType })
  entity: AttachmentsEntityType;

  @Column()
  @Index('idx_attachments_entityId')
  entityId: number;

  @ManyToOne(() => User, (user) => user.filesUploaded)
  @JoinColumn({ name: 'uploadedById' })
  uploadedBy: User;

  @Column()
  @Index('idx_attachments_uploadedById')
  uploadedById: number;

  @CreateDateColumn()
  uploadedAt: Date;
}

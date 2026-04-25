import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
} from 'typeorm';

export enum SyncType {
  REALTIME = 'REALTIME',
  BATCH = 'BATCH',
}

export enum SyncStatus {
  SUCCESS = 'SUCCESS',
  FAILED = 'FAILED',
  PARTIAL = 'PARTIAL',
}

@Entity('sync_logs')
export class SyncLog {
  @PrimaryGeneratedColumn('uuid')
  id!: string;

  @Column({ type: 'varchar', length: 20 })
  type!: SyncType;

  @Column({ type: 'varchar', length: 20 })
  status!: SyncStatus;

  @Column({ type: 'text', nullable: true })
  payload!: string;

  @Column({ type: 'text', nullable: true })
  response!: string;

  @Column({ name: 'error_message', type: 'text', nullable: true })
  errorMessage!: string;

  @CreateDateColumn({ name: 'created_at' })
  createdAt!: Date;
}
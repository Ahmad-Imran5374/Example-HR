import { Entity, PrimaryGeneratedColumn, Column } from 'typeorm';

@Entity('hcm_configs')
export class HcmConfig {
  @PrimaryGeneratedColumn('uuid')
  id!: string;

  @Column({ name: 'name', type: 'varchar', length: 100 })
  name!: string;

  @Column({ name: 'base_url', type: 'varchar', length: 500 })
  baseUrl!: string;

  @Column({ name: 'api_key', type: 'varchar', length: 255, nullable: true })
  apiKey!: string;

  @Column({ name: 'enabled', type: 'boolean', default: true })
  enabled!: boolean;

  @Column({ name: 'failure_rate', type: 'decimal', default: 0 })
  failureRate!: number;

  @Column({ name: 'delay_ms', type: 'integer', default: 0 })
  delayMs!: number;
}
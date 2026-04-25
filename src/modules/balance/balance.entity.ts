import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  ManyToOne,
  JoinColumn,
  VersionColumn,
} from 'typeorm';
import { Employee } from '../employee/employee.entity';

@Entity('balances')
export class Balance {
  @PrimaryGeneratedColumn('uuid')
  id!: string;

  @Column({ name: 'employee_id', type: 'varchar', length: 36 })
  employeeId!: string;

  @Column({ name: 'location_id', type: 'varchar', length: 50, nullable: true })
  locationId!: string;

  @Column({ name: 'total_days', type: 'integer', default: 0 })
  totalDays!: number;

  @Column({ name: 'used_days', type: 'integer', default: 0 })
  usedDays!: number;

  @Column({ name: 'remaining_days', type: 'integer', default: 0 })
  remainingDays!: number;

  @Column({ name: 'last_synced_at', type: 'datetime', nullable: true })
  lastSyncedAt!: Date;

  @VersionColumn()
  version!: number;

  @CreateDateColumn({ name: 'created_at' })
  createdAt!: Date;

  @Column({ name: 'updated_at', type: 'datetime', nullable: true })
  updatedAt!: Date;

  @ManyToOne(() => Employee, (employee) => employee.balances)
  @JoinColumn({ name: 'employee_id' })
  employee!: Employee;
}
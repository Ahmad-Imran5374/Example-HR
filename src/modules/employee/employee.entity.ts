import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  OneToMany,
} from 'typeorm';
import { Balance } from '../balance/balance.entity';
import { TimeOffRequest } from '../time-off/time-off-request.entity';

@Entity('employees')
export class Employee {
  @PrimaryGeneratedColumn('uuid')
  id!: string;

  @Column({ type: 'varchar', length: 255 })
  name!: string;

  @Column({ type: 'varchar', length: 100, nullable: true })
  email!: string;

  @Column({ type: 'varchar', length: 50, nullable: true })
  employeeNumber!: string;

  @CreateDateColumn({ name: 'created_at' })
  createdAt!: Date;

  @OneToMany(() => Balance, (balance) => balance.employee)
  balances!: Balance[];

  @OneToMany(() => TimeOffRequest, (request: TimeOffRequest) => request.employee)
  timeOffRequests!: TimeOffRequest[];
}
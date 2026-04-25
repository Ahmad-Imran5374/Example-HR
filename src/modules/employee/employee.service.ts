import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Employee } from './employee.entity';
import { CreateEmployeeDto } from './dto/create-employee.dto';

@Injectable()
export class EmployeeService {
  constructor(
    @InjectRepository(Employee)
    private readonly employeeRepository: Repository<Employee>,
  ) {}

  async create(createEmployeeDto: CreateEmployeeDto): Promise<Employee> {
    const employee = this.employeeRepository.create(createEmployeeDto);
    return this.employeeRepository.save(employee);
  }

  async findAll(): Promise<Employee[]> {
    return this.employeeRepository.find();
  }

  async findOne(id: string): Promise<Employee> {
    const employee = await this.employeeRepository.findOne({ where: { id } });
    if (!employee) {
      throw new NotFoundException(`Employee with ID ${id} not found`);
    }
    return employee;
  }

  async findByEmployeeNumber(employeeNumber: string): Promise<Employee | null> {
    return this.employeeRepository.findOne({ where: { employeeNumber } });
  }

  async findOrCreate(
    employeeNumber: string,
    name: string,
    email?: string,
  ): Promise<Employee> {
    let employee = await this.findByEmployeeNumber(employeeNumber);
    if (!employee) {
      employee = await this.create({
        name,
        email,
        employeeNumber,
      });
    }
    return employee;
  }
}
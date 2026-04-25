import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { SyncLog, SyncType, SyncStatus } from './sync-log.entity';

@Injectable()
export class SyncLogService {
  constructor(
    @InjectRepository(SyncLog)
    private readonly syncLogRepository: Repository<SyncLog>,
  ) {}

  async createLog(data: {
    type: SyncType;
    status: SyncStatus;
    payload?: string;
    response?: string;
    errorMessage?: string;
  }): Promise<string> {
    const log = this.syncLogRepository.create(data);
    const saved = await this.syncLogRepository.save(log);
    return saved.id;
  }

  async findAll(): Promise<SyncLog[]> {
    return this.syncLogRepository.find({
      order: { createdAt: 'DESC' },
      take: 100,
    });
  }

  async findByType(type: SyncType): Promise<SyncLog[]> {
    return this.syncLogRepository.find({
      where: { type },
      order: { createdAt: 'DESC' },
    });
  }
}
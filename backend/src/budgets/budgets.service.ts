import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { BudgetSnapshot } from './entities/budget-snapshot.entity';
import { CreateSnapshotDto } from './dto/create-snapshot.dto';

@Injectable()
export class BudgetsService {
  constructor(
    @InjectRepository(BudgetSnapshot)
    private budgetSnapshotRepository: Repository<BudgetSnapshot>,
  ) {}

  async createSnapshot(createSnapshotDto: CreateSnapshotDto, userId: number): Promise<BudgetSnapshot> {
    const snapshot = this.budgetSnapshotRepository.create({
      ...createSnapshotDto,
      snapshotData: JSON.stringify(createSnapshotDto.snapshotData),
      createdById: userId,
    });

    return this.budgetSnapshotRepository.save(snapshot);
  }

  async getSnapshotsByProject(projectId: number): Promise<BudgetSnapshot[]> {
    return this.budgetSnapshotRepository.find({
      where: { projectId },
      relations: ['createdBy'],
      order: { createdAt: 'DESC' },
    });
  }

  async getSnapshot(id: number): Promise<BudgetSnapshot> {
    const snapshot = await this.budgetSnapshotRepository.findOne({
      where: { id },
      relations: ['createdBy', 'project'],
    });

    if (!snapshot) {
      throw new NotFoundException(`Snapshot with ID ${id} not found`);
    }

    return snapshot;
  }

  async deleteSnapshot(id: number): Promise<void> {
    const result = await this.budgetSnapshotRepository.delete(id);

    if (result.affected === 0) {
      throw new NotFoundException(`Snapshot with ID ${id} not found`);
    }
  }
}

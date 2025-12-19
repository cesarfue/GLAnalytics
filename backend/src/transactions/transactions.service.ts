import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Transaction, TransactionKind } from './entities/transaction.entity';
import { CreateTransactionDto } from './dto/create-transaction.dto';
import { UpdateTransactionDto } from './dto/update-transaction.dto';

@Injectable()
export class TransactionsService {
  constructor(
    @InjectRepository(Transaction)
    private transactionRepository: Repository<Transaction>,
  ) {}

  async create(createTransactionDto: CreateTransactionDto, userId?: number): Promise<Transaction> {
    const transaction = this.transactionRepository.create({
      ...createTransactionDto,
      kind: createTransactionDto.label ? TransactionKind.PLANNED : TransactionKind.FORECAST,
      createdById: userId,
    });
    return this.transactionRepository.save(transaction);
  }

  async findAll(): Promise<Transaction[]> {
    return this.transactionRepository.find({
      relations: ['project', 'createdBy'],
      order: { date: 'DESC' },
    });
  }

  async findOne(id: number): Promise<Transaction> {
    return this.transactionRepository.findOne({
      where: { id },
      relations: ['project', 'createdBy'],
    });
  }

  async update(id: number, updateTransactionDto: UpdateTransactionDto): Promise<Transaction> {
    await this.transactionRepository.update(id, {
      ...updateTransactionDto,
      kind: updateTransactionDto.label ? TransactionKind.PLANNED : TransactionKind.FORECAST,
    });
    return this.findOne(id);
  }

  async remove(id: number): Promise<void> {
    await this.transactionRepository.delete(id);
  }
}

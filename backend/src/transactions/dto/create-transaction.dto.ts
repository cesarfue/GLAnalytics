import { IsString, IsNotEmpty, IsNumber, IsOptional, IsEnum, IsDateString } from 'class-validator';
import { TransactionKind } from '../entities/transaction.entity';

export class CreateTransactionDto {
  @IsDateString()
  date: string;

  @IsNumber()
  @IsOptional()
  balance?: number;

  @IsNumber()
  @IsOptional()
  income?: number;

  @IsNumber()
  @IsOptional()
  expense?: number;

  @IsString()
  @IsNotEmpty()
  category: string;

  @IsNumber()
  @IsOptional()
  projectId?: number;

  @IsString()
  @IsOptional()
  label?: string;

  @IsString()
  @IsOptional()
  pole?: string;

  @IsString()
  @IsOptional()
  reference?: string;

  @IsString()
  @IsOptional()
  comment?: string;

  @IsEnum(TransactionKind)
  @IsOptional()
  kind?: TransactionKind;
}

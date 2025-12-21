import { Entity, PrimaryGeneratedColumn, Column, ManyToOne, JoinColumn, CreateDateColumn, UpdateDateColumn } from 'typeorm';
import { User } from '../../users/entities/user.entity';
import { Project } from '../../projects/entities/project.entity';

export enum TransactionKind {
  PLANNED = 'planned',
  FORECAST = 'forecast',
}

@Entity('transactions')
export class Transaction {
  @PrimaryGeneratedColumn()
  id: number;

  @Column({ type: 'date' })
  date: Date;

  @Column({ type: 'decimal', precision: 10, scale: 2, default: 0 })
  balance: number;

  @Column({ type: 'decimal', precision: 10, scale: 2, default: 0 })
  income: number;

  @Column({ type: 'decimal', precision: 10, scale: 2, default: 0 })
  expense: number;

  @Column()
  category: string;

  @ManyToOne(() => Project, { nullable: true })
  @JoinColumn({ name: 'projectId' })
  project: Project;

  @Column({ nullable: true })
  projectId: number;

  @Column({ nullable: true })
  label: string;

  @Column({ nullable: true })
  pole: string;

  @Column({ nullable: true })
  reference: string;

  @Column({ type: 'text', nullable: true })
  comment: string;

  @Column({
    type: 'text',
    default: TransactionKind.FORECAST,
  })
  kind: TransactionKind;

  @Column({ default: false })
  completed: boolean;

  @ManyToOne(() => User, { nullable: true })
  @JoinColumn({ name: 'createdById' })
  createdBy: User;

  @Column({ nullable: true })
  createdById: number;

  @CreateDateColumn()
  createdAt: Date;

  @UpdateDateColumn()
  updatedAt: Date;
}

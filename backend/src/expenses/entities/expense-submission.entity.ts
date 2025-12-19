import { Entity, PrimaryGeneratedColumn, Column, ManyToOne, JoinColumn, CreateDateColumn, UpdateDateColumn } from 'typeorm';
import { User } from '../../users/entities/user.entity';

export enum SubmissionStatus {
  PENDING = 'pending',
  PROCESSED = 'processed',
  REJECTED = 'rejected',
}

@Entity('expense_submissions')
export class ExpenseSubmission {
  @PrimaryGeneratedColumn()
  id: number;

  @Column()
  label: string;

  @Column()
  submitterName: string;

  @Column({ type: 'decimal', precision: 10, scale: 2 })
  amount: number;

  @Column({ type: 'date' })
  date: Date;

  @Column({ nullable: true })
  attachmentUrl: string;

  @Column({
    type: 'text',
    default: SubmissionStatus.PENDING,
  })
  status: SubmissionStatus;

  @ManyToOne(() => User, { nullable: true })
  @JoinColumn({ name: 'processedById' })
  processedBy: User;

  @Column({ nullable: true })
  processedById: number;

  @Column({ type: 'datetime', nullable: true })
  processedAt: Date;

  @CreateDateColumn()
  createdAt: Date;

  @UpdateDateColumn()
  updatedAt: Date;
}

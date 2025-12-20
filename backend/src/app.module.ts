import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { TypeOrmModule } from '@nestjs/typeorm';
import { AppController } from './app.controller';
import { AppService } from './app.service';
import { AuthModule } from './auth/auth.module';
import { UsersModule } from './users/users.module';
import { TransactionsModule } from './transactions/transactions.module';
import { ProjectsModule } from './projects/projects.module';
import { CategoriesModule } from './categories/categories.module';
import { BudgetsModule } from './budgets/budgets.module';
import { User } from './users/entities/user.entity';
import { Project } from './projects/entities/project.entity';
import { Category } from './categories/entities/category.entity';
import { Transaction } from './transactions/entities/transaction.entity';
import { BudgetEstimate } from './budgets/entities/budget-estimate.entity';
import { BudgetSnapshot } from './budgets/entities/budget-snapshot.entity';
import { ExpenseSubmission } from './expenses/entities/expense-submission.entity';

@Module({
  imports: [
    ConfigModule.forRoot({
      isGlobal: true,
    }),
    TypeOrmModule.forRoot({
      type: 'sqlite',
      database: process.env.DATABASE_PATH || './data/glanalytics.db',
      entities: [User, Project, Category, Transaction, BudgetEstimate, BudgetSnapshot, ExpenseSubmission],
      synchronize: true,
      logging: false,
    }),
    AuthModule,
    UsersModule,
    TransactionsModule,
    ProjectsModule,
    CategoriesModule,
    BudgetsModule,
  ],
  controllers: [AppController],
  providers: [AppService],
})
export class AppModule {}

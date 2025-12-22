import { DataSource } from 'typeorm';
import * as fs from 'fs';
import csv from 'csv-parser';
import { Transaction, TransactionKind } from './transactions/entities/transaction.entity';
import { Project, ProjectStatus } from './projects/entities/project.entity';
import { Category, CategoryType } from './categories/entities/category.entity';
import { User, UserRole } from './users/entities/user.entity';

const CSV_PATH = process.env.CSV_PATH || '../transactions.csv';

// Fonction pour parser les dates au format français (DD/MM/YYYY)
function parseFrenchDate(dateStr: string): string {
  if (!dateStr) return new Date().toISOString().split('T')[0];

  const parts = dateStr.trim().split('/');
  if (parts.length !== 3) return new Date().toISOString().split('T')[0];

  const day = parts[0].padStart(2, '0');
  const month = parts[1].padStart(2, '0');
  const year = parts[2];

  return `${year}-${month}-${day}`;
}

// Fonction pour parser les montants au format français (€16,790.64 ou €2,232.56)
function parseFrenchAmount(amountStr: string): number {
  if (!amountStr || amountStr.trim() === '') return 0;

  // Supprimer le symbole € et les espaces
  let cleaned = amountStr.replace(/€/g, '').replace(/\s/g, '');

  // Supprimer les guillemets si présents
  cleaned = cleaned.replace(/"/g, '');

  // Remplacer la virgule des milliers par rien, et garder le point pour les décimales
  // Format: "16,790.64" ou "2,232.56"
  cleaned = cleaned.replace(/,/g, '');

  const value = parseFloat(cleaned);
  return isNaN(value) ? 0 : value;
}

async function importTransactions() {
  const dataSource = new DataSource({
    type: 'sqlite',
    database: process.env.DATABASE_PATH || './data/glanalytics.db',
    entities: [Transaction, Project, Category, User],
    synchronize: true,
  });

  await dataSource.initialize();

  const transactionRepository = dataSource.getRepository(Transaction);
  const projectRepository = dataSource.getRepository(Project);
  const categoryRepository = dataSource.getRepository(Category);
  const userRepository = dataSource.getRepository(User);

  const adminUser = await userRepository.findOne({ where: { role: UserRole.ADMIN } });

  const transactions: any[] = [];

  fs.createReadStream(CSV_PATH)
    .pipe(csv())
    .on('data', (row) => {
      transactions.push(row);
    })
    .on('end', async () => {
      console.log(`Found ${transactions.length} transactions to import`);

      let imported = 0;
      let errors = 0;

      for (const row of transactions) {
        try {
          // Créer ou récupérer le projet si spécifié
          let projectId: number | null = null;
          if (row.Projet && row.Projet.trim()) {
            const projectName = row.Projet.trim();

            // Extraire l'année du nom du projet (ex: "2025 Fulgurances")
            const yearMatch = projectName.match(/(\d{4})/);
            const year = yearMatch ? parseInt(yearMatch[1]) : new Date().getFullYear();

            // Chercher par nom ET année (composite unique constraint)
            let project = await projectRepository.findOne({
              where: {
                name: projectName,
                year: year
              }
            });

            if (!project) {
              project = projectRepository.create({
                name: projectName,
                year: year,
                status: ProjectStatus.ACTIVE,
              });

              project = await projectRepository.save(project);
              console.log(`Created project: ${project.name} (${project.year})`);
            }

            projectId = project.id;
          }

          // Créer ou récupérer la catégorie si spécifiée
          if (row.Catégorie && row.Catégorie.trim()) {
            const categoryName = row.Catégorie.trim();

            // Extraire le code si présent (format: "701 - Ventes")
            const codeMatch = categoryName.match(/^(\d+)/);
            const code = codeMatch ? codeMatch[1] : categoryName.substring(0, 10);

            // Chercher par code (qui est unique)
            let category = await categoryRepository.findOne({ where: { code: code } });

            if (!category) {
              // Extraire le libellé sans le code (format: "701 - Ventes" -> "Ventes")
              const labelMatch = categoryName.match(/^\d+\s*-\s*(.+)$/);
              const label = labelMatch ? labelMatch[1].trim() : categoryName;

              // Déterminer le type basé sur le code (6xxx = dépense, 7xxx = recette)
              const isExpense = code.startsWith('6');

              category = categoryRepository.create({
                code: code,
                label: label,
                type: isExpense ? CategoryType.EXPENSE : CategoryType.REVENUE,
              });

              category = await categoryRepository.save(category);
              console.log(`Created category: ${category.code} - ${category.label} (${category.type})`);
            }
          }

          // Parser les valeurs
          const date = parseFrenchDate(row.Date);
          const balance = parseFrenchAmount(row.Balance);
          const income = parseFrenchAmount(row.Recette);
          const expense = parseFrenchAmount(row.Dépense);

          const transaction = transactionRepository.create({
            date: date,
            balance: balance,
            income: income,
            expense: expense,
            category: row.Catégorie?.trim() || '',
            projectId,
            label: row.Libellé?.trim() || null,
            reference: row.Référence?.trim() || null,
            comment: row.Commentaire?.trim() || null,
            kind: row.Libellé?.trim() ? TransactionKind.PLANNED : TransactionKind.FORECAST,
            completed: false,
            createdById: adminUser?.id,
          });

          await transactionRepository.save(transaction);
          imported++;
        } catch (error) {
          console.error(`Error importing transaction:`, error);
          console.error('Row data:', row);
          errors++;
        }
      }

      console.log(`\nImport completed!`);
      console.log(`✓ ${imported} transactions imported`);
      if (errors > 0) {
        console.log(`✗ ${errors} transactions failed`);
      }

      await dataSource.destroy();
    });
}

importTransactions().catch((error) => console.error('Import failed:', error));

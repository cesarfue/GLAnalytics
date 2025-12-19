import { DataSource } from 'typeorm';
import { Category, CategoryType } from './categories/entities/category.entity';
import { Transaction } from './transactions/entities/transaction.entity';
import { Project } from './projects/entities/project.entity';
import { User } from './users/entities/user.entity';

async function cleanupCategories() {
  const dataSource = new DataSource({
    type: 'sqlite',
    database: process.env.DATABASE_PATH || './data/glanalytics.db',
    entities: [Transaction, Project, Category, User],
    synchronize: false,
  });

  await dataSource.initialize();

  const categoryRepository = dataSource.getRepository(Category);
  const transactionRepository = dataSource.getRepository(Transaction);

  console.log('Starting category cleanup...\n');

  // Récupérer toutes les catégories
  const categories = await categoryRepository.find();
  console.log(`Found ${categories.length} categories`);

  const categoriesToKeep = new Map<string, Category>();
  const categoriesToDelete: Category[] = [];

  for (const category of categories) {
    // Vérifier si le label contient le code au début (format: "701 - Ventes")
    const labelMatch = category.label.match(/^\d+\s*-\s*(.+)$/);

    if (labelMatch) {
      // Le label contient le code, extraire juste la partie label
      const cleanLabel = labelMatch[1].trim();
      const key = `${category.code}-${cleanLabel}`;

      if (!categoriesToKeep.has(key)) {
        // Mettre à jour cette catégorie avec le label nettoyé
        category.label = cleanLabel;
        categoriesToKeep.set(key, category);
        console.log(`Cleaning: ${category.code} - "${category.label}" (removed code from label)`);
      } else {
        // C'est un doublon, marquer pour suppression
        categoriesToDelete.push(category);
        console.log(`Duplicate found: ${category.code} - ${category.label} (ID: ${category.id}) - will be deleted`);
      }
    } else {
      // Le label est déjà propre
      const key = `${category.code}-${category.label}`;

      if (!categoriesToKeep.has(key)) {
        categoriesToKeep.set(key, category);
      } else {
        // C'est un doublon, marquer pour suppression
        categoriesToDelete.push(category);
        console.log(`Duplicate found: ${category.code} - ${category.label} (ID: ${category.id}) - will be deleted`);
      }
    }
  }

  // Sauvegarder les catégories nettoyées
  const keptCategories = Array.from(categoriesToKeep.values());
  await categoryRepository.save(keptCategories);
  console.log(`\nCleaned and saved ${keptCategories.length} categories`);

  // Pour chaque catégorie à supprimer, mettre à jour les transactions qui l'utilisent
  for (const categoryToDelete of categoriesToDelete) {
    // Trouver la catégorie de remplacement (celle avec le même code et label nettoyé)
    const replacement = keptCategories.find(c =>
      c.code === categoryToDelete.code &&
      c.label === categoryToDelete.label.replace(/^\d+\s*-\s*/, '')
    );

    if (replacement && replacement.id !== categoryToDelete.id) {
      // Mettre à jour les transactions qui référencent cette catégorie
      const transactions = await transactionRepository.find({
        where: { category: `${categoryToDelete.code} - ${categoryToDelete.label}` }
      });

      for (const transaction of transactions) {
        transaction.category = `${replacement.code} - ${replacement.label}`;
      }

      if (transactions.length > 0) {
        await transactionRepository.save(transactions);
        console.log(`Updated ${transactions.length} transactions from category ${categoryToDelete.id} to ${replacement.id}`);
      }

      // Supprimer la catégorie dupliquée
      await categoryRepository.remove(categoryToDelete);
      console.log(`Deleted duplicate category: ${categoryToDelete.code} - ${categoryToDelete.label} (ID: ${categoryToDelete.id})`);
    }
  }

  console.log(`\n✓ Cleanup completed!`);
  console.log(`✓ ${keptCategories.length} categories kept`);
  console.log(`✓ ${categoriesToDelete.length} duplicate categories removed`);

  await dataSource.destroy();
}

cleanupCategories().catch((error) => console.error('Cleanup failed:', error));

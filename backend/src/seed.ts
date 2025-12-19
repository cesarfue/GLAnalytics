import { DataSource } from 'typeorm';
import * as bcrypt from 'bcrypt';
import { User, UserRole } from './users/entities/user.entity';
import { Project, ProjectStatus } from './projects/entities/project.entity';
import { Category, CategoryType } from './categories/entities/category.entity';

async function seed() {
  const dataSource = new DataSource({
    type: 'sqlite',
    database: process.env.DATABASE_PATH || './data/glanalytics.db',
    entities: [User, Project, Category],
    synchronize: true,
  });

  await dataSource.initialize();

  const userRepository = dataSource.getRepository(User);
  const projectRepository = dataSource.getRepository(Project);
  const categoryRepository = dataSource.getRepository(Category);

  const existingAdmin = await userRepository.findOne({ where: { role: UserRole.ADMIN } });
  if (!existingAdmin) {
    const admin = new User();
    admin.firstName = 'Admin';
    admin.lastName = 'User';
    admin.passwordHash = await bcrypt.hash('admin123', 10);
    admin.role = UserRole.ADMIN;
    admin.requiresPasswordReset = false;
    await userRepository.save(admin);
    console.log('Created default admin user (Admin User / admin123)');
  }

  const projectsData = [
    { name: '2025 Fulgurances', year: 2025, paheko_id: 1 },
    { name: '2025 Chatoyantes', year: 2025, paheko_id: 2 },
    { name: '2025', year: 2025, paheko_id: 6 },
  ];

  for (const data of projectsData) {
    const existing = await projectRepository.findOne({ where: { name: data.name } });
    if (!existing) {
      const project = new Project();
      project.name = data.name;
      project.year = data.year;
      project.paheko_id = data.paheko_id;
      project.status = ProjectStatus.ACTIVE;
      await projectRepository.save(project);
      console.log(`Created project: ${project.name}`);
    }
  }

  const categoriesData = [
    { code: '6135', label: 'Locations mobilières', type: CategoryType.EXPENSE },
    { code: '623', label: 'Publicité, publications, relations publiques', type: CategoryType.EXPENSE },
    { code: '622', label: "Rémunérations d'intermédiaires et honoraires", type: CategoryType.EXPENSE },
    { code: '6411', label: 'Salaires, appointements', type: CategoryType.EXPENSE },
    { code: '740', label: 'Subventions reçues', type: CategoryType.REVENUE },
    { code: '701', label: 'Ventes de produits finis', type: CategoryType.REVENUE },
    { code: '706', label: 'Prestations de services', type: CategoryType.REVENUE },
  ];

  for (const data of categoriesData) {
    const existing = await categoryRepository.findOne({ where: { code: data.code } });
    if (!existing) {
      const category = new Category();
      category.code = data.code;
      category.label = data.label;
      category.type = data.type;
      await categoryRepository.save(category);
      console.log(`Created category: ${category.code} - ${category.label}`);
    }
  }

  await dataSource.destroy();
  console.log('Seed completed!');
}

seed().catch((error) => console.error('Seed failed:', error));

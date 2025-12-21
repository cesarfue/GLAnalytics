import { DataSource } from "typeorm";
import * as bcrypt from "bcrypt";
import { User, UserRole } from "./users/entities/user.entity";

async function seed() {
  const dataSource = new DataSource({
    type: "sqlite",
    database: process.env.DATABASE_PATH || "./data/glanalytics.db",
    entities: [User],
    synchronize: true,
  });

  await dataSource.initialize();

  const userRepository = dataSource.getRepository(User);

  const existingAdmin = await userRepository.findOne({
    where: { role: UserRole.ADMIN },
  });
  if (!existingAdmin) {
    const admin = new User();
    admin.firstName = "Admin";
    admin.lastName = "User";
    admin.passwordHash = await bcrypt.hash("admin123", 10);
    admin.role = UserRole.ADMIN;
    admin.requiresPasswordReset = false;
    await userRepository.save(admin);
    console.log("Created default admin user (Admin User / admin123)");
  }
  await dataSource.destroy();
  console.log("Seed completed!");
}

seed().catch((error) => console.error("Seed failed:", error));

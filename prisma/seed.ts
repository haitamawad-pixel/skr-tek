import { PrismaClient, Role } from "@prisma/client";
import bcrypt from "bcryptjs";

const prisma = new PrismaClient();

async function main() {
  const adminHash = await bcrypt.hash("admin123", 10);
  const accountantHash = await bcrypt.hash("accountant123", 10);

  await prisma.user.upsert({
    where: { username: "admin" },
    update: { passwordHash: adminHash, role: Role.ADMIN },
    create: {
      username: "admin",
      passwordHash: adminHash,
      role: Role.ADMIN,
    },
  });

  await prisma.user.upsert({
    where: { username: "accountant" },
    update: { passwordHash: accountantHash, role: Role.ACCOUNTANT },
    create: {
      username: "accountant",
      passwordHash: accountantHash,
      role: Role.ACCOUNTANT,
    },
  });

  await prisma.appSettings.upsert({
    where: { id: "default" },
    update: {},
    create: {
      id: "default",
      dataRoot: process.env.DATA_ROOT ?? "./data",
    },
  });
}

main()
  .then(() => prisma.$disconnect())
  .catch(async (e) => {
    console.error(e);
    await prisma.$disconnect();
    process.exit(1);
  });

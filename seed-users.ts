import { PrismaClient } from '@prisma/client'
import bcrypt from 'bcryptjs'

const prisma = new PrismaClient()

async function main() {
  const users = [
    { name: "Raphael Constantine", email: "raphael@jsfgroups.com" },
    { name: "Elizabeth Garcia", email: "elizabeth@jsfgroups.com" },
    { name: "Joel Valenzuela", email: "joel@jsfgroups.com" },
    { name: "Ricky Reyes", email: "ricky@jsfgroups.com" }
  ];

  const hashedPassword = await bcrypt.hash("jsf2026", 10);

  for (const u of users) {
    const existing = await prisma.user.findUnique({ where: { email: u.email } });
    if (!existing) {
      await prisma.user.create({
        data: {
          name: u.name,
          email: u.email,
          hashedPassword: hashedPassword,
          role: "ADMIN"
        }
      });
      console.log(`Created user ${u.name}`);
    } else {
      await prisma.user.update({
        where: { email: u.email },
        data: { hashedPassword: hashedPassword, name: u.name, role: "ADMIN" }
      });
      console.log(`Updated user ${u.name}`);
    }
  }
}

main()
  .catch(e => { console.error(e); process.exit(1); })
  .finally(async () => { await prisma.$disconnect(); });

import { PrismaClient } from "@prisma/client";
import bcrypt from "bcryptjs";

const prisma = new PrismaClient();

async function main() {
  const newPassword = "Jsf@2026";
  const hashedPassword = await bcrypt.hash(newPassword, 10);

  const existingUser = await prisma.user.findFirst({
    where: {
      OR: [
        { name: "jsfadmin" },
        { email: "jsfadmin@jsfgroups.com" },
        { email: "jsfadmin" }
      ]
    }
  });

  if (existingUser) {
    const updated = await prisma.user.update({
      where: { id: existingUser.id },
      data: {
        name: "jsfadmin",
        hashedPassword,
        failedLogins: 0,
        lockedUntil: null
      }
    });
    console.log(`Successfully updated password for user '${updated.name}' (ID: ${updated.id}, Email: ${updated.email}) to '${newPassword}'.`);
  } else {
    const newUser = await prisma.user.create({
      data: {
        name: "jsfadmin",
        email: "jsfadmin@jsfgroups.com",
        hashedPassword,
        role: "ADMIN",
        companyId: "JSF Groups"
      }
    });
    console.log(`Successfully created admin user '${newUser.name}' (${newUser.email}) with password '${newPassword}'.`);
  }
}

main()
  .catch((e) => {
    console.error("Error setting password:", e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });

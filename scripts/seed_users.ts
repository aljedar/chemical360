import { PrismaClient } from "@prisma/client";
const prisma = new PrismaClient();

async function run() {
  console.log("Deleting old users...");
  await prisma.user.deleteMany({});
  
  console.log("Inserting new users...");
  const newUsers = [
    { id: "user_raphael", name: "Raphael Constantine", email: "raphael@jsfgroups.com", role: "ADMIN" },
    { id: "user_elizabeth", name: "Elizabeth Garcia", email: "elizabeth@jsfgroups.com", role: "ADMIN" },
    { id: "user_joel", name: "Joel Valenzuela", email: "joel@jsfgroups.com", role: "ADMIN" },
    { id: "user_ricky", name: "Ricky Reyes", email: "ricky@jsfgroups.com", role: "ADMIN" },
  ];

  for (const user of newUsers) {
    await prisma.user.create({ data: user });
    console.log(`Created: ${user.name}`);
  }
  
  console.log("Done!");
}
run();

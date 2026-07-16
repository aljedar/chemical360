import { PrismaClient } from "@prisma/client";
const prisma = new PrismaClient();

async function run() {
  const users = await prisma.user.findMany({ select: { id: true, name: true, email: true, role: true } });
  const employees = await prisma.employee.findMany({ select: { id: true, name: true, employeeCode: true, department: true } });
  
  console.log("=== USERS (Admins) ===");
  console.table(users);
  
  console.log("\n=== EMPLOYEES ===");
  console.table(employees);
}
run();

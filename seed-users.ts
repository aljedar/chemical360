import { PrismaClient } from '@prisma/client'

const prisma = new PrismaClient()

async function main() {
  console.log("Seeding hardcoded users into the database for Chat Directory...")

  const users = [
    {
      id: "cmp3w55u20000rhccii4vaccounts",
      name: "Accounts Admin",
      email: "accounts@jsfgroups.com",
      role: "ADMIN"
    },
    {
      id: "cmp3w55u20000rhccii4vbemy",
      name: "JSF Admin",
      email: "admin@jsfgroups.com",
      role: "ADMIN"
    },
    {
      id: "cmp53vz950000rhw8y5nahruser",
      name: "HR User",
      email: "hr@jsfgroups.com",
      role: "HR"
    },
    {
      id: "cmp53vz950000rhw8y5nafdus",
      name: "Sales User",
      email: "sales@jsfgroups.com",
      role: "SALES"
    },
    {
      id: "cmq2ricky000001adminjsfg",
      name: "Ricky",
      email: "ricky@jsfgroups.com",
      role: "ADMIN"
    }
  ]

  for (const user of users) {
    await prisma.user.upsert({
      where: { id: user.id },
      update: { name: user.name, email: user.email, role: user.role },
      create: user
    })
    console.log(`Upserted user: ${user.name}`)
  }

  console.log("All users seeded successfully!")
}

main()
  .catch((e) => {
    console.error(e)
    process.exit(1)
  })
  .finally(async () => {
    await prisma.$disconnect()
  })

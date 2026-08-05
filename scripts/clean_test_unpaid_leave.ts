import { PrismaClient } from "@prisma/client"

const prisma = new PrismaClient()

async function main() {
  const testLeave = await prisma.leaveRequest.findFirst({
    where: {
      referenceNumber: "LR-2026-0003"
    }
  })

  if (testLeave) {
    await prisma.leaveRequest.delete({
      where: { id: testLeave.id }
    })
    console.log(`Successfully deleted test leave request ${testLeave.referenceNumber}`)
  } else {
    console.log("No leave request found with reference LR-2026-0003, checking all 4-day approved unpaid leaves...")
    const unpaidTest = await prisma.leaveRequest.findFirst({
      where: {
        type: "Unpaid Leave",
        days: 4,
        status: "APPROVED"
      }
    })
    if (unpaidTest) {
      await prisma.leaveRequest.delete({ where: { id: unpaidTest.id } })
      console.log(`Successfully deleted test leave request ${unpaidTest.id}`)
    } else {
      console.log("No test unpaid leave found.")
    }
  }
}

main()
  .then(() => prisma.$disconnect())
  .catch(async (e) => {
    console.error(e)
    await prisma.$disconnect()
    process.exit(1)
  })

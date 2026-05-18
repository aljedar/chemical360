const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();

async function seed() {
  console.log('🌱 Seeding Advanced HR Profiles...');

  // Clean existing seed entities safely
  await prisma.employeeReminder.deleteMany();
  await prisma.employeeAddon.deleteMany();
  await prisma.leaveRequest.deleteMany();
  await prisma.employee.deleteMany();

  // 1. Seed Naveen Kumar Kosana
  const employee1 = await prisma.employee.create({
    data: {
      employeeCode: 'JDR-0037',
      name: 'Naveen Kumar',
      lastName: 'Kosana',
      personalPhone: '+971 50 123 4567',
      personalEmail: 'naveen@jsfgroups.com',
      address: 'Al Qusais, Dubai, UAE',
      department: 'Engineering',
      company: 'Al Jedar Tr. LLC',
      location: 'Dubai Main Office',
      gender: 'Male',
      country: 'India',
      birthDate: new Date('1988-08-15'),
      photoFileId: null,
      eid: '784-1988-1234567-1',
      eidExpiryDate: new Date('2027-12-31'),
      contractExpiryDate: new Date('2027-06-30'),
      passportId: 'Z1234567',
      passportIssueDate: new Date('2020-01-01'),
      passportExpiryDate: new Date('2030-01-01'),
      labourCardId: '987654321',
      labourCardExpiryDate: new Date('2027-06-30'),
      salary: 9500.0,
      insuranceCost: 450.0,
      insuranceDetails: 'AXA Gold Premium Health Plan',
      leaveAllowance: 30.0,
      leaveBalance: 16.0,
    }
  });

  await prisma.employeeAddon.createMany({
    data: [
      {
        employeeId: employee1.id,
        type: 'Phone Package',
        cost: 150.0,
        details: 'Du Unlimited Calling + 10GB Data Plan'
      },
      {
        employeeId: employee1.id,
        type: 'Corporate Laptop',
        cost: 120.0,
        details: 'MacBook Pro M3 16GB (Amortized Monthly)'
      }
    ]
  });

  await prisma.employeeReminder.createMany({
    data: [
      {
        employeeId: employee1.id,
        text: 'Renew Emirates ID (EID) registration details',
        date: new Date('2027-12-01'),
        completed: false
      },
      {
        employeeId: employee1.id,
        text: 'Passport Renewal standard console alert',
        date: new Date('2029-12-01'),
        completed: false
      }
    ]
  });

  await prisma.leaveRequest.create({
    data: {
      employeeId: employee1.id,
      startDate: new Date('2026-06-01'),
      endDate: new Date('2026-06-15'),
      days: 14,
      reason: 'Annual vacation to India',
      status: 'APPROVED',
      signature: "data:image/svg+xml;utf8,<svg xmlns='http://www.w3.org/2000/svg' width='100' height='30'><path d='M10,20 Q30,5 50,20 T90,10' stroke='gold' stroke-width='2' fill='none'/></svg>"
    }
  });

  // 2. Seed Farhan Akhtar
  const employee2 = await prisma.employee.create({
    data: {
      employeeCode: 'JDR-0012',
      name: 'Farhan',
      lastName: 'Akhtar',
      personalPhone: '+971 52 987 6543',
      personalEmail: 'farhan@jsfgroups.com',
      address: 'Sharjah, UAE',
      department: 'Fabrication',
      company: 'Al Jedar Tr. LLC',
      location: 'Dubai Main Office',
      gender: 'Male',
      country: 'Pakistan',
      birthDate: new Date('1992-05-12'),
      eid: '784-1992-7654321-2',
      eidExpiryDate: new Date('2026-09-30'),
      contractExpiryDate: new Date('2026-09-30'),
      passportId: 'P7654321',
      passportIssueDate: new Date('2018-05-01'),
      passportExpiryDate: new Date('2028-05-01'),
      labourCardId: '123456789',
      labourCardExpiryDate: new Date('2026-09-30'),
      salary: 7200.0,
      insuranceCost: 320.0,
      insuranceDetails: 'AXA Silver Plus Health Plan',
      leaveAllowance: 30.0,
      leaveBalance: 30.0,
    }
  });

  await prisma.employeeAddon.createMany({
    data: [
      {
        employeeId: employee2.id,
        type: 'Corporate Lease Car',
        cost: 1800.0,
        details: 'Toyota Corolla 2024 (Monthly lease)'
      }
    ]
  });

  await prisma.employeeReminder.createMany({
    data: [
      {
        employeeId: employee2.id,
        text: 'Q2 Performance Feedback Review',
        date: new Date('2026-06-30'),
        completed: false
      }
    ]
  });

  // 3. Seed Mariam Al Suwaidi
  const employee3 = await prisma.employee.create({
    data: {
      employeeCode: 'JSF-0088',
      name: 'Mariam',
      lastName: 'Al Suwaidi',
      personalPhone: '+971 56 333 4444',
      personalEmail: 'mariam@jsfgroups.com',
      address: 'Sharjah Office, Sharjah, UAE',
      department: 'Management',
      company: 'Al Jedar Tr. LLC',
      location: 'Sharjah Branch Office',
      gender: 'Female',
      country: 'United Arab Emirates',
      birthDate: new Date('1995-11-20'),
      eid: '784-1995-1112223-9',
      eidExpiryDate: new Date('2028-11-20'),
      contractExpiryDate: new Date('2028-11-20'),
      passportId: 'E9998888',
      passportIssueDate: new Date('2022-11-20'),
      passportExpiryDate: new Date('2032-11-20'),
      labourCardId: '111222333',
      labourCardExpiryDate: new Date('2028-11-20'),
      salary: 18500.0,
      insuranceCost: 650.0,
      insuranceDetails: 'AXA Platinum Executive Health Plan',
      leaveAllowance: 30.0,
      leaveBalance: 30.0,
    }
  });

  await prisma.employeeAddon.createMany({
    data: [
      {
        employeeId: employee3.id,
        type: 'Phone Scheme',
        cost: 350.0,
        details: 'VIP Enterprise Calling Package'
      }
    ]
  });

  await prisma.employeeReminder.createMany({
    data: [
      {
        employeeId: employee3.id,
        text: 'Board Meeting Slides Review',
        date: new Date('2026-05-25'),
        completed: false
      }
    ]
  });

  console.log('🎉 Seeding finished successfully. Mapped profiles ready in HR Database!');
  await prisma.$disconnect();
}

seed();

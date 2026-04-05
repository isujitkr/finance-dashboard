require('dotenv').config();
const mongoose = require('mongoose');
const User = require('../models/User');
const FinancialRecord = require('../models/FinancialRecord');
const { ROLES, USER_STATUS, CATEGORIES } = require('../config/constants');
const connectDB = require('../config/db');

const seedUsers = async () => {
  const users = [
    {
      firstName: 'Super',
      lastName: 'Admin',
      email: 'admin@zorvyn.com',
      password: 'Admin@1234',
      role: ROLES.ADMIN,
      status: USER_STATUS.ACTIVE,
    },
    {
      firstName: 'Jane',
      lastName: 'Analyst',
      email: 'analyst@zorvyn.com',
      password: 'Analyst@1234',
      role: ROLES.ANALYST,
      status: USER_STATUS.ACTIVE,
    },
    {
      firstName: 'John',
      lastName: 'Viewer',
      email: 'viewer@zorvyn.com',
      password: 'Viewer@1234',
      role: ROLES.VIEWER,
      status: USER_STATUS.ACTIVE,
    },
    {
      firstName: 'Sara',
      lastName: 'Johnson',
      email: 'sara@zorvyn.com',
      password: 'Sara@1234',
      role: ROLES.ANALYST,
      status: USER_STATUS.ACTIVE,
    },
    {
      firstName: 'Mike',
      lastName: 'Inactive',
      email: 'inactive@zorvyn.com',
      password: 'Inactive@1234',
      role: ROLES.VIEWER,
      status: USER_STATUS.INACTIVE,
    },
  ];

  console.log(' Seeding users...');
const userPromises = users.map(user => new User(user).save());
const createdUsers = await Promise.all(userPromises);
  console.log(` Created ${createdUsers.length} users`);
  return createdUsers;
};

const generateRecords = (adminId, count = 150) => {
  const records = [];
  const now = new Date();

  const incomeCategories = CATEGORIES.INCOME;
  const expenseCategories = CATEGORIES.EXPENSE;

  for (let i = 0; i < count; i++) {
    const isIncome = Math.random() > 0.45;
    const type = isIncome ? 'income' : 'expense';
    const categories = isIncome ? incomeCategories : expenseCategories;
    const category = categories[Math.floor(Math.random() * categories.length)];

    // Spread records across last 12 months
    const daysBack = Math.floor(Math.random() * 365);
    const date = new Date(now);
    date.setDate(date.getDate() - daysBack);

    const amount = isIncome
      ? parseFloat((Math.random() * 8000 + 500).toFixed(2))
      : parseFloat((Math.random() * 2000 + 20).toFixed(2));

    const descriptions = {
      salary: 'Monthly salary payment',
      freelance: 'Freelance project payment',
      investment: 'Investment returns',
      rental: 'Rental income',
      business: 'Business revenue',
      gift: 'Gift received',
      other_income: 'Miscellaneous income',
      food: 'Grocery and dining expenses',
      transport: 'Transportation and commute costs',
      housing: 'Rent and maintenance',
      utilities: 'Electricity, water, internet bills',
      healthcare: 'Medical expenses',
      entertainment: 'Movies, subscriptions, leisure',
      education: 'Courses and books',
      shopping: 'Clothing and personal items',
      insurance: 'Insurance premium',
      taxes: 'Tax payment',
      other_expense: 'Miscellaneous expense',
    };

    records.push({
      amount,
      type,
      category,
      date,
      description: descriptions[category] || 'Financial transaction',
      currency: 'INR',
      isRecurring: Math.random() > 0.85,
      recurringFrequency: Math.random() > 0.85 ? 'monthly' : null,
      createdBy: adminId,
    });
  }

  return records;
};

const seedRecords = async (adminId) => {
  console.log(' Seeding financial records...');
  const records = generateRecords(adminId, 200);
  const created = await FinancialRecord.insertMany(records);
  console.log(` Created ${created.length} financial records`);
};

const runSeeder = async () => {
  try {
    await connectDB();

    // Clear existing data
    console.log(' Clearing existing data...');
    await User.deleteMany({});
    await FinancialRecord.deleteMany({});
    console.log(' Existing data cleared');

    const users = await seedUsers();
    const admin = users.find((u) => u.role === ROLES.ADMIN);
    await seedRecords(admin._id);

    console.log('\n Seeding completed successfully!\n');
    console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━');
    console.log(' Seeded Accounts:');
    console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━');
    console.log('  ADMIN   → admin@zorvyn.com   / Admin@1234');
    console.log('  ANALYST → analyst@zorvyn.com / Analyst@1234');
    console.log('  VIEWER  → viewer@zorvyn.com  / Viewer@1234');
    console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━\n');

    await mongoose.disconnect();
    process.exit(0);
  } catch (error) {
    console.error(' Seeding failed:', error.message);
    await mongoose.disconnect();
    process.exit(1);
  }
};

runSeeder();
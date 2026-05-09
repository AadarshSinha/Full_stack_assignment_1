require('dotenv').config();
const bcrypt = require('bcryptjs');
const { db, initializeDatabase } = require('./config/database');

initializeDatabase();

console.log('Seeding database...');

const hash = (pw) => bcrypt.hashSync(pw, 10);

// Clear existing data
db.exec('DELETE FROM expenses; DELETE FROM categories; DELETE FROM users;');

// Users
const insertUser = db.prepare('INSERT INTO users (name, email, password, role, department) VALUES (?, ?, ?, ?, ?)');
const users = [
  ['Alice Employee', 'employee@test.com', hash('password123'), 'employee', 'Engineering'],
  ['Bob Manager', 'manager@test.com', hash('password123'), 'manager', 'Engineering'],
  ['Carol Admin', 'admin@test.com', hash('password123'), 'admin', 'Operations'],
  ['Dave Developer', 'dave@test.com', hash('password123'), 'employee', 'Engineering'],
  ['Eve Designer', 'eve@test.com', hash('password123'), 'employee', 'Design'],
];

const userIds = users.map((u) => insertUser.run(...u).lastInsertRowid);

// Categories
const insertCat = db.prepare('INSERT INTO categories (name, description) VALUES (?, ?)');
const categories = [
  ['Travel', 'Flight, hotel, transportation expenses'],
  ['Meals', 'Team meals and client dinners'],
  ['Software', 'Software licenses and subscriptions'],
  ['Hardware', 'Computer equipment and peripherals'],
  ['Office Supplies', 'General office supplies'],
  ['Internet', 'Home internet reimbursement for remote work'],
  ['Training', 'Courses, conferences, and certifications'],
  ['Miscellaneous', 'Other expenses'],
];

const catIds = categories.map((c) => insertCat.run(...c).lastInsertRowid);

// Expenses
const insertExp = db.prepare(`
  INSERT INTO expenses (user_id, category_id, title, description, amount, currency, status, expense_date, approved_by, approved_at)
  VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
`);

const expenses = [
  [userIds[0], catIds[0], 'Flight to NYC', 'Team offsite travel', 450.00, 'USD', 'approved', '2025-04-15', userIds[1], '2025-04-16'],
  [userIds[0], catIds[1], 'Team lunch', 'Sprint planning lunch', 85.50, 'USD', 'approved', '2025-04-20', userIds[1], '2025-04-21'],
  [userIds[0], catIds[2], 'JetBrains license', 'Annual IDE license', 249.00, 'USD', 'pending', '2025-05-01', null, null],
  [userIds[0], catIds[5], 'April internet', 'Home internet reimbursement', 75.00, 'USD', 'pending', '2025-04-30', null, null],
  [userIds[3], catIds[3], 'Mechanical keyboard', 'Ergonomic keyboard', 180.00, 'USD', 'approved', '2025-03-10', userIds[1], '2025-03-11'],
  [userIds[3], catIds[6], 'AWS certification', 'Cloud practitioner exam', 300.00, 'USD', 'pending', '2025-05-05', null, null],
  [userIds[4], catIds[2], 'Figma Pro', 'Annual design tool license', 144.00, 'USD', 'rejected', '2025-04-10', userIds[1], '2025-04-12'],
  [userIds[4], catIds[3], 'Drawing tablet', 'Wacom tablet for design work', 329.99, 'EUR', 'pending', '2025-05-03', null, null],
  [userIds[0], catIds[0], 'Uber to airport', 'Ride to JFK', 62.00, 'USD', 'approved', '2025-04-15', userIds[1], '2025-04-16'],
  [userIds[3], catIds[1], 'Client dinner', 'Dinner with Acme Corp', 195.00, 'USD', 'pending', '2025-05-07', null, null],
];

for (const exp of expenses) {
  insertExp.run(...exp);
}

console.log(`Seeded ${users.length} users, ${categories.length} categories, ${expenses.length} expenses.`);
console.log('Done.');
process.exit(0);

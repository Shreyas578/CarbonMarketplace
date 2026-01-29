import { getDb } from '../config/database.js';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import bcrypt from 'bcryptjs';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

async function setupDatabase() {
  try {
    console.log('🚀 Starting SQLite database setup...');

    // Check if DB file exists, if we want to reset for schema change, we might want to delete it first
    // But for now, we'll try to just apply schema if it handles IF NOT EXISTS correctly.
    // However, since we added columns, existing tables won't update easily with pure SQL. 
    // It's safer to delete the file for a fresh start in DEV mode.

    const dbPath = path.join(process.cwd(), 'data', 'database.sqlite');
    if (fs.existsSync(dbPath)) {
      console.log('🗑️ Deleting existing database to apply new schema...');
      fs.unlinkSync(dbPath);
    }

    const db = await getDb();

    // Read schema file
    const schemaPath = path.join(__dirname, 'schema.sql');
    const schema = fs.readFileSync(schemaPath, 'utf-8');

    // Execute schema
    await db.exec(schema);

    console.log('✅ Database schema created successfully!');

    // Run seed data
    console.log('🌱 Seeding initial data...');
    await seedData(db);

    console.log('✅ Database setup complete!');
    process.exit(0);
  } catch (error) {
    console.error('❌ Database setup failed:', error);
    process.exit(1);
  }
}

async function seedData(db: any) {
  const hashedPassword = await bcrypt.hash('password123', 10);

  // Seed Government Admin
  await db.run(
    `INSERT INTO government_admins (id, username, password) VALUES (?, ?, ?)`,
    ['admin1', 'admin', hashedPassword]
  );

  // Seed farmers
  const farmers = [
    {
      id: 'f1',
      name: 'Rajesh Kumar',
      email: 'rajesh@farmer.com',
      mobile: '9876543210',
      aadhaar: '1234-5678-9012',
      landSize: 15,
      landId: 'KA/BLR/2024/001',
      bankDetails: 'SBI ****1234',
      currentCrop: 'mango',
      sowingYear: 2023,
      walletBalance: 720000,
      totalCCGenerated: 450,
      password: hashedPassword
    },
    {
      id: 'f2',
      name: 'Priya Sharma',
      email: 'priya@farmer.com',
      mobile: '9876543211',
      aadhaar: '5678-9012-3456',
      landSize: 10,
      landId: 'MH/PUN/2024/042',
      bankDetails: 'HDFC ****5678',
      currentCrop: 'cotton',
      sowingYear: 2024,
      walletBalance: 480000,
      totalCCGenerated: 320,
      password: hashedPassword
    }
  ];

  for (const farmer of farmers) {
    await db.run(
      `INSERT INTO farmers (id, name, email, mobile, password, aadhaar, land_size, land_id, bank_details, current_crop, sowing_year, wallet_balance, total_cc_generated)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [farmer.id, farmer.name, farmer.email, farmer.mobile, farmer.password, farmer.aadhaar, farmer.landSize, farmer.landId, farmer.bankDetails, farmer.currentCrop, farmer.sowingYear, farmer.walletBalance, farmer.totalCCGenerated]
    );
  }

  // Seed companies
  const companies = [
    {
      id: 'c1',
      name: 'Tata Steel Ltd',
      email: 'admin@tatasteel.com',
      mobile: '9998887770',
      registrationNumber: 'CIN-L27100MH',
      requiredCC: 500,
      allocatedCC: 350,
      usedCC: 200,
      password: hashedPassword
    }
  ];

  for (const company of companies) {
    await db.run(
      `INSERT INTO companies (id, name, email, mobile, password, registration_number, required_cc, allocated_cc, used_cc)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [company.id, company.name, company.email, company.mobile, company.password, company.registrationNumber, company.requiredCC, company.allocatedCC, company.usedCC]
    );
  }

  // Update government wallet
  await db.run(
    `UPDATE government_wallet 
     SET cc_balance = ?,
         money_balance = ?,
         total_cc_generated = ?,
         total_cc_allocated = ?,
         total_cc_used = ?,
         total_cc_expired = ?
     WHERE id = 1`,
    [570, 5560000, 1570, 950, 650, 50]
  );
}

setupDatabase();

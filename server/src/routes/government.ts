import express from 'express';
import { getDb } from '../config/database.js';

const router = express.Router();

/**
 * Get all farmers for verification
 */
router.get('/farmers', async (req, res) => {
  try {
    const db = await getDb();
    const farmers = await db.all('SELECT * FROM farmers');
    res.json({ success: true, data: farmers });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
});

/**
 * Get all companies for verification
 */
router.get('/companies', async (req, res) => {
  try {
    const db = await getDb();
    const companies = await db.all('SELECT * FROM companies');
    res.json({ success: true, data: companies });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
});

/**
 * Get government stats
 */
router.get('/stats', async (req, res) => {
  try {
    const db = await getDb();
    const stats = await db.get('SELECT * FROM government_wallet WHERE id = 1');
    const totalFarmers = await db.get('SELECT COUNT(*) as count FROM farmers');
    const totalCompanies = await db.get('SELECT COUNT(*) as count FROM companies');

    res.json({
      success: true,
      data: {
        ...stats,
        totalFarmers: totalFarmers.count,
        totalCompanies: totalCompanies.count
      }
    });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
});

/**
 * Verify Farmer
 */
router.patch('/verify-farmer/:id', async (req, res) => {
  try {
    const { id } = req.params;
    const db = await getDb();
    await db.run('UPDATE farmers SET status = "verified" WHERE id = ?', id);
    res.json({ success: true, message: 'Farmer verified' });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
});

/**
 * Verify Company
 */
router.patch('/verify-company/:id', async (req, res) => {
  try {
    const { id } = req.params;
    const db = await getDb();
    await db.run('UPDATE companies SET status = "verified" WHERE id = ?', id);
    res.json({ success: true, message: 'Company verified' });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
});

/**
 * Allocate CC to Company
 */
router.post('/allocate-cc', async (req, res) => {
  try {
    const { companyId, ccAmount, years } = req.body;
    const db = await getDb();

    // Check if gov has enough cc
    const gov = await db.get('SELECT cc_balance FROM government_wallet WHERE id = 1');
    if (gov.cc_balance < ccAmount) {
      return res.status(400).json({ success: false, error: 'Insufficient CC in Government Wallet' });
    }

    await db.run(
      'UPDATE companies SET allocated_cc = allocated_cc + ?, compliance_year = ?, request_status = ? WHERE id = ?',
      [ccAmount, years, 'allocated', companyId]
    );
    await db.run('UPDATE government_wallet SET cc_balance = cc_balance - ? WHERE id = 1', ccAmount);

    const txId = `t_${Date.now()}`;
    await db.run(
      `INSERT INTO transactions (id, type, amount, cc_amount, from_entity, to_entity, status, description)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
      [txId, 'cc_allocation', 0, ccAmount, 'Government', 'Company', 'completed', `Allocated ${ccAmount} CC for ${years} years`]
    );

    res.json({ success: true, message: 'CC Allocated to Company' });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
});

import { payFarmer } from '../services/carbonService.js';

/**
 * Process Individual Farmer Payout (Year-End)
 */
router.post('/payout/:farmerId', async (req, res) => {
  try {
    const { farmerId } = req.params;
    const amount = await payFarmer(farmerId);
    res.json({ success: true, amount, message: 'Payout processed successfully' });
  } catch (error: any) {
    res.status(400).json({ success: false, error: error.message });
  }
});

/**
 * Get pending disaster relief requests
 */
router.get('/pending-disasters', async (req, res) => {
  try {
    const db = await getDb();
    const farmers = await db.all('SELECT * FROM farmers WHERE disaster_status = "pending"');
    res.json({ success: true, data: farmers });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
});

/**
 * Approve disaster relief and pay farmer
 */
router.post('/approve-disaster/:farmerId', async (req, res) => {
  try {
    const { farmerId } = req.params;
    const { amount } = req.body;
    const db = await getDb();

    // Deduct from gov and pay farmer
    await db.run('UPDATE farmers SET wallet_balance = wallet_balance + ?, disaster_status = "approved" WHERE id = ?', [amount, farmerId]);
    await db.run('UPDATE government_wallet SET wallet_balance = wallet_balance - ? WHERE id = 1', amount);

    // Create transaction
    const txId = `t_${Date.now()}`;
    const farmer = await db.get('SELECT name FROM farmers WHERE id = ?', farmerId);
    await db.run(
      `INSERT INTO transactions (id, type, amount, cc_amount, from_entity, to_entity, status, description)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
      [txId, 'disaster_relief', amount, 0, 'Government', farmer.name, 'completed', 'Disaster Relief Payout (Calamity Insurance)']
    );

    res.json({ success: true, message: 'Disaster relief approved and paid' });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
});

export default router;

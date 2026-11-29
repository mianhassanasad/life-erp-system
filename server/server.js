require('dotenv').config();
const express = require('express');
const { Pool } = require('pg');
const cors = require('cors');
const bodyParser = require('body-parser');

const app = express();

app.use(cors());
app.use(express.json({ limit: '10mb' }));
app.use(bodyParser.json({ limit: '10mb' }));

const connectionString = process.env.DATABASE_URL;
if (!connectionString) {
    console.error('Missing DATABASE_URL environment variable.');
}

const pool = new Pool({
    connectionString,
    ssl: { rejectUnauthorized: false },
    max: 5,
    idleTimeoutMillis: 30000,
    connectionTimeoutMillis: 10000
});

let dbInitialized = false;

async function ensureDatabase() {
    if (dbInitialized) return;
    if (!connectionString) {
        throw new Error('Missing DATABASE_URL environment variable.');
    }

    const client = await pool.connect();
    try {
        await client.query(`
            CREATE TABLE IF NOT EXISTS category_budgets (
                id SERIAL PRIMARY KEY,
                category TEXT,
                month TEXT DEFAULT '',
                budget_limit DOUBLE PRECISION DEFAULT 0
            );
        `);

        await client.query(`
            ALTER TABLE category_budgets
            ADD COLUMN IF NOT EXISTS month TEXT DEFAULT '';
        `);

        await client.query(`
            UPDATE category_budgets
            SET month = COALESCE(NULLIF(month, ''), TO_CHAR(CURRENT_DATE, 'YYYY-MM'))
            WHERE month IS NULL OR month = '';
        `);

        await client.query(`
            ALTER TABLE category_budgets
            DROP CONSTRAINT IF EXISTS category_budgets_category_key;
        `);

        await client.query(`
            CREATE UNIQUE INDEX IF NOT EXISTS category_budgets_category_month_idx
            ON category_budgets (category, month);
        `);

        await client.query(`
            CREATE TABLE IF NOT EXISTS accounts (
                id SERIAL PRIMARY KEY,
                name TEXT,
                balance DOUBLE PRECISION DEFAULT 0
            );
        `);

        await client.query(`
            CREATE TABLE IF NOT EXISTS transactions (
                id SERIAL PRIMARY KEY,
                date TEXT,
                type TEXT,
                amount DOUBLE PRECISION,
                description TEXT,
                category TEXT,
                account_id INTEGER REFERENCES accounts(id)
            );
        `);

        await client.query(`
            CREATE TABLE IF NOT EXISTS bird_breeding_pairs (
                id SERIAL PRIMARY KEY,
                cage_no TEXT,
                male_code TEXT,
                female_code TEXT,
                mutation TEXT,
                start_date TEXT,
                notes TEXT
            );
        `);

        await client.query(`
            CREATE TABLE IF NOT EXISTS bird_clutches (
                id SERIAL PRIMARY KEY,
                pair_id INTEGER REFERENCES bird_breeding_pairs(id) ON DELETE CASCADE,
                lay_date TEXT,
                total_eggs INTEGER,
                fertile_eggs INTEGER,
                dead_in_shell INTEGER,
                babies_hatched INTEGER,
                notes TEXT
            );
        `);

        await client.query(`
            CREATE TABLE IF NOT EXISTS stock_entries (
                id SERIAL PRIMARY KEY,
                date TEXT NOT NULL,
                code TEXT NOT NULL,
                entry_type TEXT NOT NULL,
                qty INTEGER NOT NULL,
                amount DOUBLE PRECISION DEFAULT 0,
                account_id INTEGER,
                business_type TEXT DEFAULT 'Store',
                sub_category TEXT DEFAULT 'Perfume',
                notes TEXT,
                transaction_id INTEGER
            );
        `);

        await client.query(`
            ALTER TABLE stock_entries
            ADD COLUMN IF NOT EXISTS transaction_id INTEGER;
        `);

        await client.query(`
            CREATE TABLE IF NOT EXISTS udhaar_records (
                id SERIAL PRIMARY KEY,
                udhaar_type TEXT NOT NULL,
                person_name TEXT NOT NULL,
                phone TEXT DEFAULT '',
                date TEXT NOT NULL,
                due_date TEXT DEFAULT '',
                total_amount DOUBLE PRECISION NOT NULL,
                paid_amount DOUBLE PRECISION DEFAULT 0,
                account_id INTEGER REFERENCES accounts(id),
                notes TEXT DEFAULT '',
                status TEXT DEFAULT 'PENDING',
                transaction_id INTEGER
            );
        `);

        await client.query(`
            CREATE TABLE IF NOT EXISTS udhaar_payments (
                id SERIAL PRIMARY KEY,
                udhaar_id INTEGER REFERENCES udhaar_records(id) ON DELETE CASCADE,
                date TEXT NOT NULL,
                amount DOUBLE PRECISION NOT NULL,
                account_id INTEGER REFERENCES accounts(id),
                notes TEXT DEFAULT '',
                transaction_id INTEGER
            );
        `);

        const existingAccounts = await client.query('SELECT COUNT(*)::int AS count FROM accounts');
        if (existingAccounts.rows[0].count === 0) {
            const defaultAccounts = [
                'Wallet', 'B/Wallet', 'Indrive', 'Jazz Cash',
                'Bond', 'Qurbani', 'Kameti', 'Money Box', 'Business',
                'Bank Account', 'Easypaisa', 'Meezan Bank', 'HBL Account', 'Store Drawer'
            ];

            for (const acc of defaultAccounts) {
                await client.query('INSERT INTO accounts (name, balance) VALUES ($1, 0)', [acc]);
            }
        }

        dbInitialized = true;
    } finally {
        client.release();
    }
}

app.use(async (req, res, next) => {
    try {
        await ensureDatabase();
        next();
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

// --- FINANCE ROUTES ---
app.get('/api/accounts', async (req, res) => {
    try {
        const result = await pool.query('SELECT * FROM accounts ORDER BY id ASC');
        res.json({ accounts: result.rows });
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

app.get('/api/transactions', async (req, res) => {
    try {
        const result = await pool.query('SELECT * FROM transactions ORDER BY date DESC, id DESC');
        res.json({ transactions: result.rows });
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

app.get('/api/budgets', async (req, res) => {
    try {
        const { month } = req.query;
        if (month) {
            const result = await pool.query(
                'SELECT * FROM category_budgets WHERE month = $1 ORDER BY id ASC',
                [month]
            );
            return res.json({ budgets: result.rows });
        }
        const result = await pool.query('SELECT * FROM category_budgets ORDER BY month DESC, id ASC');
        res.json({ budgets: result.rows });
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

app.post('/api/budgets', async (req, res) => {
    try {
        const { category, budget_limit, month } = req.body;
        const limitVal = Number(budget_limit) || 0;
        const monthVal = month || new Date().toISOString().slice(0, 7);

        await pool.query(
            `INSERT INTO category_budgets (category, month, budget_limit) VALUES ($1, $2, $3)
             ON CONFLICT (category, month) DO UPDATE SET budget_limit = EXCLUDED.budget_limit`,
            [category, monthVal, limitVal]
        );
        res.json({ message: 'Budget saved!' });
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

app.post('/api/transactions', async (req, res) => {
    const client = await pool.connect();
    try {
        const { date, type, amount, description, category, account_id } = req.body;
        const numAmount = Number(amount) || 0;
        const accId = Number(account_id) || 1;
        const txType = type || 'EXPENSE';
        const txDate = date || new Date().toISOString().split('T')[0];

        await client.query('BEGIN');
        const insertRes = await client.query(
            `INSERT INTO transactions (date, type, amount, description, category, account_id)
             VALUES ($1, $2, $3, $4, $5, $6) RETURNING id`,
            [txDate, txType, numAmount, description || '', category || 'Others', accId]
        );
        const balanceChange = txType === 'INCOME' ? numAmount : -numAmount;
        await client.query('UPDATE accounts SET balance = balance + $1 WHERE id = $2', [balanceChange, accId]);
        await client.query('COMMIT');

        res.json({ message: 'Recorded!', id: insertRes.rows[0].id });
    } catch (err) {
        await client.query('ROLLBACK');
        res.status(500).json({ error: err.message });
    } finally {
        client.release();
    }
});

app.put('/api/transactions/:id', async (req, res) => {
    const client = await pool.connect();
    try {
        const { id } = req.params;
        const { date, type, amount, description, category, account_id } = req.body;

        await client.query('BEGIN');
        const oldRes = await client.query('SELECT * FROM transactions WHERE id = $1', [id]);
        if (oldRes.rowCount === 0) {
            await client.query('ROLLBACK');
            return res.status(404).json({ error: 'Not found' });
        }
        const oldRow = oldRes.rows[0];
        const rev = oldRow.type === 'INCOME' ? -Number(oldRow.amount) : Number(oldRow.amount);
        await client.query('UPDATE accounts SET balance = balance + $1 WHERE id = $2', [rev, oldRow.account_id]);

        const newAmt = Number(amount) || 0;
        const newType = type || oldRow.type;
        const newAccId = Number(account_id) || oldRow.account_id;
        const newChange = newType === 'INCOME' ? newAmt : -newAmt;

        await client.query('UPDATE accounts SET balance = balance + $1 WHERE id = $2', [newChange, newAccId]);
        await client.query(
            `UPDATE transactions SET date = $1, type = $2, amount = $3, description = $4, category = $5, account_id = $6
             WHERE id = $7`,
            [date, newType, newAmt, description, category, newAccId, id]
        );
        await client.query('COMMIT');

        res.json({ message: 'Updated!' });
    } catch (err) {
        await client.query('ROLLBACK');
        res.status(500).json({ error: err.message });
    } finally {
        client.release();
    }
});

app.delete('/api/transactions/:id', async (req, res) => {
    const client = await pool.connect();
    try {
        await client.query('BEGIN');
        const rowRes = await client.query('SELECT * FROM transactions WHERE id = $1', [req.params.id]);
        if (rowRes.rowCount === 0) {
            await client.query('ROLLBACK');
            return res.status(404).json({ error: 'Not found' });
        }
        const row = rowRes.rows[0];
        const rev = row.type === 'INCOME' ? -Number(row.amount) : Number(row.amount);
        await client.query('UPDATE accounts SET balance = balance + $1 WHERE id = $2', [rev, row.account_id]);
        await client.query('DELETE FROM transactions WHERE id = $1', [req.params.id]);
        await client.query('COMMIT');

        res.json({ message: 'Deleted!' });
    } catch (err) {
        await client.query('ROLLBACK');
        res.status(500).json({ error: err.message });
    } finally {
        client.release();
    }
});

app.post('/api/transfer', async (req, res) => {
    const client = await pool.connect();
    try {
        const { date, amount, from_account_id, to_account_id, description } = req.body;
        const amt = Number(amount) || 0;
        const fromId = Number(from_account_id);
        const toId = Number(to_account_id);
        const dt = date || new Date().toISOString().split('T')[0];

        await client.query('BEGIN');
        await client.query('UPDATE accounts SET balance = balance - $1 WHERE id = $2', [amt, fromId]);
        await client.query('UPDATE accounts SET balance = balance + $1 WHERE id = $2', [amt, toId]);
        await client.query(
            `INSERT INTO transactions (date, type, amount, description, category, account_id)
             VALUES ($1, 'EXPENSE', $2, $3, 'Transfer', $4)`,
            [dt, amt, `Out: ${description || ''}`, fromId]
        );
        await client.query(
            `INSERT INTO transactions (date, type, amount, description, category, account_id)
             VALUES ($1, 'INCOME', $2, $3, 'Transfer', $4)`,
            [dt, amt, `In: ${description || ''}`, toId]
        );
        await client.query('COMMIT');

        res.json({ message: 'Transferred!' });
    } catch (err) {
        await client.query('ROLLBACK');
        res.status(500).json({ error: err.message });
    } finally {
        client.release();
    }
});

// --- UDHAAR (LOANS & CREDIT LEDGER) ROUTES ---
app.get('/api/udhaar', async (req, res) => {
    try {
        const recordsRes = await pool.query('SELECT * FROM udhaar_records ORDER BY date DESC, id DESC');
        const paymentsRes = await pool.query('SELECT * FROM udhaar_payments ORDER BY date DESC, id DESC');
        res.json({ records: recordsRes.rows, payments: paymentsRes.rows });
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

app.post('/api/udhaar', async (req, res) => {
    const client = await pool.connect();
    try {
        const { udhaar_type, person_name, phone, date, due_date, total_amount, account_id, notes, affect_account } = req.body;
        const amt = Number(total_amount) || 0;
        const accId = Number(account_id) || 1;
        const dt = date || new Date().toISOString().split('T')[0];
        const type = udhaar_type === 'TAKEN' ? 'TAKEN' : 'GIVEN';
        const shouldAffectAccount = affect_account !== false;

        await client.query('BEGIN');

        let txId = null;
        if (shouldAffectAccount && amt > 0) {
            const txType = type === 'TAKEN' ? 'INCOME' : 'EXPENSE';
            const desc = type === 'TAKEN'
                ? `Udhaar Liya (${person_name})${notes ? ': ' + notes : ''}`
                : `Udhaar Diya (${person_name})${notes ? ': ' + notes : ''}`;

            const txRes = await client.query(
                `INSERT INTO transactions (date, type, amount, description, category, account_id)
                 VALUES ($1, $2, $3, $4, 'Udhaar', $5) RETURNING id`,
                [dt, txType, amt, desc, accId]
            );
            txId = txRes.rows[0].id;
            const balChange = txType === 'INCOME' ? amt : -amt;
            await client.query('UPDATE accounts SET balance = balance + $1 WHERE id = $2', [balChange, accId]);
        }

        const insRes = await client.query(
            `INSERT INTO udhaar_records (udhaar_type, person_name, phone, date, due_date, total_amount, paid_amount, account_id, notes, status, transaction_id)
             VALUES ($1, $2, $3, $4, $5, $6, 0, $7, $8, 'PENDING', $9) RETURNING id`,
            [type, person_name, phone || '', dt, due_date || '', amt, accId, notes || '', txId]
        );

        await client.query('COMMIT');
        res.json({ message: 'Udhaar recorded!', id: insRes.rows[0].id });
    } catch (err) {
        await client.query('ROLLBACK');
        res.status(500).json({ error: err.message });
    } finally {
        client.release();
    }
});

app.post('/api/udhaar/:id/payment', async (req, res) => {
    const client = await pool.connect();
    try {
        const { id } = req.params;
        const { date, amount, account_id, notes } = req.body;
        const payAmt = Number(amount) || 0;
        const accId = Number(account_id) || 1;
        const dt = date || new Date().toISOString().split('T')[0];

        await client.query('BEGIN');
        const recRes = await client.query('SELECT * FROM udhaar_records WHERE id = $1', [id]);
        if (recRes.rowCount === 0) {
            await client.query('ROLLBACK');
            return res.status(404).json({ error: 'Udhaar record not found' });
        }

        const rec = recRes.rows[0];
        const newPaid = Number(rec.paid_amount) + payAmt;
        const newStatus = newPaid >= Number(rec.total_amount) ? 'SETTLED' : 'PARTIAL';

        const txType = rec.udhaar_type === 'TAKEN' ? 'EXPENSE' : 'INCOME';
        const desc = rec.udhaar_type === 'TAKEN'
            ? `Udhaar Wapsi Paid (${rec.person_name})${notes ? ': ' + notes : ''}`
            : `Udhaar Wapsi Received (${rec.person_name})${notes ? ': ' + notes : ''}`;

        const txRes = await client.query(
            `INSERT INTO transactions (date, type, amount, description, category, account_id)
             VALUES ($1, $2, $3, $4, 'Udhaar', $5) RETURNING id`,
            [dt, txType, payAmt, desc, accId]
        );
        const balChange = txType === 'INCOME' ? payAmt : -payAmt;
        await client.query('UPDATE accounts SET balance = balance + $1 WHERE id = $2', [balChange, accId]);

        await client.query(
            `INSERT INTO udhaar_payments (udhaar_id, date, amount, account_id, notes, transaction_id)
             VALUES ($1, $2, $3, $4, $5, $6)`,
            [id, dt, payAmt, accId, notes || '', txRes.rows[0].id]
        );

        await client.query(
            `UPDATE udhaar_records SET paid_amount = $1, status = $2 WHERE id = $3`,
            [newPaid, newStatus, id]
        );

        await client.query('COMMIT');
        res.json({ message: 'Payment recorded!' });
    } catch (err) {
        await client.query('ROLLBACK');
        res.status(500).json({ error: err.message });
    } finally {
        client.release();
    }
});

app.delete('/api/udhaar/:id', async (req, res) => {
    const client = await pool.connect();
    try {
        const { id } = req.params;
        await client.query('BEGIN');
        const recRes = await client.query('SELECT * FROM udhaar_records WHERE id = $1', [id]);
        if (recRes.rowCount === 0) {
            await client.query('ROLLBACK');
            return res.status(404).json({ error: 'Not found' });
        }
        const rec = recRes.rows[0];

        const paysRes = await client.query('SELECT * FROM udhaar_payments WHERE udhaar_id = $1', [id]);
        for (const p of paysRes.rows) {
            if (p.transaction_id) {
                const txR = await client.query('SELECT * FROM transactions WHERE id = $1', [p.transaction_id]);
                if (txR.rowCount > 0) {
                    const tx = txR.rows[0];
                    const rev = tx.type === 'INCOME' ? -Number(tx.amount) : Number(tx.amount);
                    await client.query('UPDATE accounts SET balance = balance + $1 WHERE id = $2', [rev, tx.account_id]);
                    await client.query('DELETE FROM transactions WHERE id = $1', [tx.id]);
                }
            }
        }

        if (rec.transaction_id) {
            const mainTxR = await client.query('SELECT * FROM transactions WHERE id = $1', [rec.transaction_id]);
            if (mainTxR.rowCount > 0) {
                const tx = mainTxR.rows[0];
                const rev = tx.type === 'INCOME' ? -Number(tx.amount) : Number(tx.amount);
                await client.query('UPDATE accounts SET balance = balance + $1 WHERE id = $2', [rev, tx.account_id]);
                await client.query('DELETE FROM transactions WHERE id = $1', [tx.id]);
            }
        }

        await client.query('DELETE FROM udhaar_records WHERE id = $1', [id]);
        await client.query('COMMIT');
        res.json({ message: 'Udhaar deleted!' });
    } catch (err) {
        await client.query('ROLLBACK');
        res.status(500).json({ error: err.message });
    } finally {
        client.release();
    }
});

// --- BIRD BREEDING & CLUTCH ROUTES ---
app.get('/api/bird-breeding', async (req, res) => {
    try {
        const pairsRes = await pool.query('SELECT * FROM bird_breeding_pairs ORDER BY id DESC');
        const clutchesRes = await pool.query('SELECT * FROM bird_clutches ORDER BY id DESC');
        res.json({ pairs: pairsRes.rows, clutches: clutchesRes.rows });
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

app.post('/api/bird-breeding/pairs', async (req, res) => {
    try {
        const { cage_no, male_code, female_code, mutation, start_date, notes } = req.body;
        const result = await pool.query(
            `INSERT INTO bird_breeding_pairs (cage_no, male_code, female_code, mutation, start_date, notes)
             VALUES ($1, $2, $3, $4, $5, $6) RETURNING id`,
            [cage_no || '', male_code || '', female_code || '', mutation || '', start_date || new Date().toISOString().split('T')[0], notes || '']
        );
        res.json({ message: 'Pair added!', id: result.rows[0].id });
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

app.delete('/api/bird-breeding/pairs/:id', async (req, res) => {
    const client = await pool.connect();
    try {
        await client.query('BEGIN');
        await client.query('DELETE FROM bird_clutches WHERE pair_id = $1', [req.params.id]);
        await client.query('DELETE FROM bird_breeding_pairs WHERE id = $1', [req.params.id]);
        await client.query('COMMIT');
        res.json({ message: 'Deleted!' });
    } catch (err) {
        await client.query('ROLLBACK');
        res.status(500).json({ error: err.message });
    } finally {
        client.release();
    }
});

app.post('/api/bird-breeding/clutches', async (req, res) => {
    try {
        const { pair_id, lay_date, total_eggs, fertile_eggs, dead_in_shell, babies_hatched, notes } = req.body;
        await pool.query(
            `INSERT INTO bird_clutches (pair_id, lay_date, total_eggs, fertile_eggs, dead_in_shell, babies_hatched, notes)
             VALUES ($1, $2, $3, $4, $5, $6, $7)`,
            [
                pair_id,
                lay_date || new Date().toISOString().split('T')[0],
                Number(total_eggs) || 0,
                Number(fertile_eggs) || 0,
                Number(dead_in_shell) || 0,
                Number(babies_hatched) || 0,
                notes || ''
            ]
        );
        res.json({ message: 'Clutch recorded!' });
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

app.delete('/api/bird-breeding/clutches/:id', async (req, res) => {
    try {
        await pool.query('DELETE FROM bird_clutches WHERE id = $1', [req.params.id]);
        res.json({ message: 'Deleted!' });
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

// --- MASTER STOCK & ENTRIES ---
app.get('/api/erp/items', async (req, res) => {
    try {
        const result = await pool.query('SELECT * FROM stock_entries ORDER BY id ASC');
        const entries = result.rows;

        const uniqueMap = new Map();
        entries.forEach((e) => {
            const key = `${e.business_type}_${e.sub_category}_${e.code}`;
            if (!uniqueMap.has(key)) {
                uniqueMap.set(key, {
                    business_type: e.business_type,
                    sub_category: e.sub_category,
                    code: e.code
                });
            }
        });

        const items = Array.from(uniqueMap.values());

        const processedItems = items.map((item) => {
            const itemEntries = entries.filter(
                (e) => e.code === item.code && e.business_type === item.business_type && e.sub_category === item.sub_category
            );
            const pur = itemEntries.filter((e) => e.entry_type === 'PURCHASE');
            const sale = itemEntries.filter((e) => e.entry_type === 'SALE');
            const death = itemEntries.filter((e) => e.entry_type === 'DEATH');
            const shared = itemEntries.filter((e) => e.entry_type === 'SHARED_EXPENSE');

            const purchase_qty = pur.reduce((s, e) => s + Number(e.qty), 0);
            const sale_qty = sale.reduce((s, e) => s + Number(e.qty), 0);
            const death_qty = death.reduce((s, e) => s + Number(e.qty), 0);
            const stock = purchase_qty - sale_qty - death_qty;

            const base_purchase_amount = pur.reduce((s, e) => s + Number(e.amount), 0);
            const shared_amount = shared.reduce((s, e) => s + Number(e.amount), 0);
            const total_cost = base_purchase_amount + shared_amount;

            const sale_amount = sale.reduce((s, e) => s + Number(e.amount), 0);
            const total_qty_ever = purchase_qty > 0 ? purchase_qty : 1;
            const cost_per_unit = total_cost / total_qty_ever;
            const death_loss = death_qty * cost_per_unit;
            const net_profit = sale_amount - (sale_qty * cost_per_unit);

            const firstPur = pur[0] || {};
            const firstSale = sale[0] || {};

            return {
                ...item,
                id: item.code,
                purchase_qty,
                sale_qty,
                death: death_qty,
                stock,
                purchase_amount: total_cost,
                base_purchase_amount,
                shared_amount,
                sale_amount,
                avg_cost: cost_per_unit,
                death_loss,
                net_profit,
                purchase_date: firstPur.date || '-',
                purchase_price: firstPur.amount || 0,
                sale_date: firstSale.date || '-',
                sale_price: firstSale.amount || 0
            };
        });

        res.json({ items: processedItems, entries });
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

function buildStockTransactionMeta(entryType, sub, biz, code, numQty) {
    if (entryType === 'PURCHASE') {
        return {
            txType: 'EXPENSE',
            description: `Purchase (${sub}): ${code} (Qty: ${numQty})`,
            category: biz
        };
    }
    if (entryType === 'SALE') {
        return {
            txType: 'INCOME',
            description: `Sale (${sub}): ${code} (Qty: ${numQty})`,
            category: biz
        };
    }
    return null;
}

app.post('/api/erp/entries', async (req, res) => {
    const client = await pool.connect();
    try {
        const { date, code, entry_type, qty, amount, account_id, notes, business_type, sub_category } = req.body;
        const numQty = Number(qty) || 0;
        const numAmt = Number(amount) || 0;
        const dt = date || new Date().toISOString().split('T')[0];
        const accId = Number(account_id) || 1;
        const biz = business_type || 'Store';
        const sub = biz === 'Store' ? (sub_category || 'Perfume') : biz;

        await client.query('BEGIN');

        let txId = null;
        const txMeta = buildStockTransactionMeta(entry_type, sub, biz, code, numQty);
        if (txMeta && numAmt > 0) {
            const txRes = await client.query(
                `INSERT INTO transactions (date, type, amount, description, category, account_id)
                 VALUES ($1, $2, $3, $4, $5, $6) RETURNING id`,
                [dt, txMeta.txType, numAmt, txMeta.description, txMeta.category, accId]
            );
            txId = txRes.rows[0].id;
            const balanceChange = txMeta.txType === 'INCOME' ? numAmt : -numAmt;
            await client.query('UPDATE accounts SET balance = balance + $1 WHERE id = $2', [balanceChange, accId]);
        }

        await client.query(
            `INSERT INTO stock_entries (date, code, entry_type, qty, amount, account_id, business_type, sub_category, notes, transaction_id)
             VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10)`,
            [dt, code, entry_type, numQty, numAmt, accId, biz, sub, notes || '', txId]
        );

        await client.query('COMMIT');
        res.json({ message: 'Entry added!' });
    } catch (err) {
        await client.query('ROLLBACK');
        res.status(500).json({ error: err.message });
    } finally {
        client.release();
    }
});

// --- BULK CSV / EXCEL IMPORT ---
app.post('/api/erp/entries/bulk', async (req, res) => {
    const client = await pool.connect();
    try {
        const { rows, default_date, account_id, affect_account } = req.body;
        if (!Array.isArray(rows) || rows.length === 0) {
            return res.status(400).json({ error: 'No rows provided for import.' });
        }

        const fallbackDate = default_date || new Date().toISOString().split('T')[0];
        const accId = Number(account_id) || 1;
        const shouldAffectAccount = affect_account === true;
        let importedCount = 0;

        await client.query('BEGIN');

        for (const r of rows) {
            const rawCode = String(r.code || r.Code || '').trim();
            if (!rawCode) continue;

            const rawCat = String(r.category || r.Category || 'Perfume').trim();
            const isBirds = rawCat.toLowerCase().includes('bird');
            const isBakri = rawCat.toLowerCase().includes('bakri') || rawCat.toLowerCase().includes('goat');
            const biz = isBirds ? 'Birds' : isBakri ? 'Bakri' : 'Store';
            const sub = biz === 'Store' ? (rawCat || 'Perfume') : biz;

            const rawType = String(r.type || r.entry_type || 'PURCHASE').trim().toUpperCase();
            const entryType = rawType.includes('SALE') ? 'SALE' : rawType.includes('DEATH') ? 'DEATH' : 'PURCHASE';

            const numQty = Number(r.quantity || r.qty || 1) || 1;
            const numAmt = Number(r.amount || r.Amount || 0) || 0;
            const dt = String(r.date || r.Date || '').trim() || fallbackDate;
            const notes = String(r.details || r.Details || r.notes || '').trim();

            let txId = null;
            const txMeta = buildStockTransactionMeta(entryType, sub, biz, rawCode, numQty);
            if (shouldAffectAccount && txMeta && numAmt > 0) {
                const txRes = await client.query(
                    `INSERT INTO transactions (date, type, amount, description, category, account_id)
                     VALUES ($1, $2, $3, $4, $5, $6) RETURNING id`,
                    [dt, txMeta.txType, numAmt, txMeta.description, txMeta.category, accId]
                );
                txId = txRes.rows[0].id;
                const balChange = txMeta.txType === 'INCOME' ? numAmt : -numAmt;
                await client.query('UPDATE accounts SET balance = balance + $1 WHERE id = $2', [balChange, accId]);
            }

            await client.query(
                `INSERT INTO stock_entries (date, code, entry_type, qty, amount, account_id, business_type, sub_category, notes, transaction_id)
                 VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10)`,
                [dt, rawCode, entryType, numQty, numAmt, accId, biz, sub, notes, txId]
            );
            importedCount++;
        }

        await client.query('COMMIT');
        res.json({ message: `${importedCount} entries imported successfully!`, count: importedCount });
    } catch (err) {
        await client.query('ROLLBACK');
        res.status(500).json({ error: err.message });
    } finally {
        client.release();
    }
});

// --- JSON BACKUP RESTORE ---
app.post('/api/backup/restore', async (req, res) => {
    const client = await pool.connect();
    try {
        const { accounts, transactions, stock_entries, budgets, udhaar_records, udhaar_payments } = req.body;
        await client.query('BEGIN');

        if (Array.isArray(transactions)) {
            await client.query('DELETE FROM transactions');
            for (const t of transactions) {
                await client.query(
                    `INSERT INTO transactions (id, date, type, amount, description, category, account_id)
                     VALUES ($1, $2, $3, $4, $5, $6, $7)`,
                    [t.id, t.date, t.type, Number(t.amount) || 0, t.description || '', t.category || 'Others', t.account_id || 1]
                );
            }
        }

        if (Array.isArray(stock_entries)) {
            await client.query('DELETE FROM stock_entries');
            for (const e of stock_entries) {
                await client.query(
                    `INSERT INTO stock_entries (id, date, code, entry_type, qty, amount, account_id, business_type, sub_category, notes, transaction_id)
                     VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11)`,
                    [e.id, e.date, e.code, e.entry_type, Number(e.qty) || 0, Number(e.amount) || 0, e.account_id || 1, e.business_type || 'Store', e.sub_category || 'Perfume', e.notes || '', e.transaction_id || null]
                );
            }
        }

        if (Array.isArray(accounts)) {
            for (const a of accounts) {
                await client.query('UPDATE accounts SET balance = $1 WHERE id = $2', [Number(a.balance) || 0, a.id]);
            }
        }

        if (Array.isArray(budgets)) {
            await client.query('DELETE FROM category_budgets');
            for (const b of budgets) {
                await client.query(
                    `INSERT INTO category_budgets (category, month, budget_limit) VALUES ($1, $2, $3)`,
                    [b.category, b.month || new Date().toISOString().slice(0, 7), Number(b.budget_limit) || 0]
                );
            }
        }

        if (Array.isArray(udhaar_records)) {
            await client.query('DELETE FROM udhaar_payments');
            await client.query('DELETE FROM udhaar_records');
            for (const u of udhaar_records) {
                await client.query(
                    `INSERT INTO udhaar_records (id, udhaar_type, person_name, phone, date, due_date, total_amount, paid_amount, account_id, notes, status, transaction_id)
                     VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12)`,
                    [u.id, u.udhaar_type, u.person_name, u.phone || '', u.date, u.due_date || '', Number(u.total_amount) || 0, Number(u.paid_amount) || 0, u.account_id || 1, u.notes || '', u.status || 'PENDING', u.transaction_id || null]
                );
            }
            if (Array.isArray(udhaar_payments)) {
                for (const p of udhaar_payments) {
                    await client.query(
                        `INSERT INTO udhaar_payments (id, udhaar_id, date, amount, account_id, notes, transaction_id)
                         VALUES ($1, $2, $3, $4, $5, $6, $7)`,
                        [p.id, p.udhaar_id, p.date, Number(p.amount) || 0, p.account_id || 1, p.notes || '', p.transaction_id || null]
                    );
                }
            }
        }

        await client.query('COMMIT');
        res.json({ message: 'Backup restored successfully!' });
    } catch (err) {
        await client.query('ROLLBACK');
        res.status(500).json({ error: err.message });
    } finally {
        client.release();
    }
});

app.post('/api/erp/shared-expense', async (req, res) => {
    const client = await pool.connect();
    try {
        const { date, expense_type, title, total_amount, account_id, business_type, sub_category, selected_codes } = req.body;
        const totalAmt = Number(total_amount) || 0;
        const dt = date || new Date().toISOString().split('T')[0];
        const accId = Number(account_id) || 1;
        const biz = business_type || 'Store';
        const sub = biz === 'Store' ? (sub_category || 'Perfume') : biz;
        const expType = expense_type || 'Medicine';

        const entriesRes = await client.query('SELECT * FROM stock_entries');
        const uniqueCodes = new Set();
        entriesRes.rows.forEach((e) => {
            if (e.business_type === biz && e.sub_category === sub) {
                uniqueCodes.add(e.code);
            }
        });

        const targetCodes = selected_codes && selected_codes.length > 0 ? selected_codes : Array.from(uniqueCodes);
        if (targetCodes.length === 0) {
            return res.status(400).json({ error: 'Pehle is category mein koi item code add karein!' });
        }

        const sharePerCode = totalAmt / targetCodes.length;

        await client.query('BEGIN');
        for (const code of targetCodes) {
            await client.query(
                `INSERT INTO stock_entries (date, code, entry_type, qty, amount, account_id, business_type, sub_category, notes)
                 VALUES ($1, $2, 'SHARED_EXPENSE', 0, $3, $4, $5, $6, $7)`,
                [dt, code, sharePerCode, accId, biz, sub, `[${expType}] ${title}`]
            );
        }

        if (totalAmt > 0) {
            await client.query('UPDATE accounts SET balance = balance - $1 WHERE id = $2', [totalAmt, accId]);
            await client.query(
                `INSERT INTO transactions (date, type, amount, description, category, account_id)
                 VALUES ($1, 'EXPENSE', $2, $3, $4, $5)`,
                [dt, totalAmt, `${expType} (${sub}): ${title} (Divided on ${targetCodes.join(', ')})`, biz, accId]
            );
        }

        await client.query('COMMIT');
        res.json({ message: 'Expense divided successfully!' });
    } catch (err) {
        await client.query('ROLLBACK');
        res.status(500).json({ error: err.message });
    } finally {
        client.release();
    }
});

app.put('/api/erp/entries/:id', async (req, res) => {
    const client = await pool.connect();
    try {
        const { id } = req.params;
        const { date, code, entry_type, qty, amount, account_id, notes } = req.body;

        await client.query('BEGIN');
        const oldEntryRes = await client.query('SELECT * FROM stock_entries WHERE id = $1', [id]);
        if (oldEntryRes.rowCount === 0) {
            await client.query('ROLLBACK');
            return res.status(404).json({ error: 'Entry not found' });
        }

        const oldEntry = oldEntryRes.rows[0];
        const newQty = Number(qty) || 0;
        const newAmt = Number(amount) || 0;
        const newDate = date || oldEntry.date;
        const newCode = code || oldEntry.code;
        const newType = entry_type || oldEntry.entry_type;
        const newAccId = Number(account_id) || Number(oldEntry.account_id) || 1;
        const newNotes = notes !== undefined ? notes : (oldEntry.notes || '');
        const biz = oldEntry.business_type || 'Store';
        const sub = biz === 'Store' ? (oldEntry.sub_category || 'Perfume') : biz;

        let linkedTx = null;
        if (oldEntry.transaction_id) {
            const txById = await client.query('SELECT * FROM transactions WHERE id = $1', [oldEntry.transaction_id]);
            if (txById.rowCount > 0) linkedTx = txById.rows[0];
        }
        if (!linkedTx && (oldEntry.entry_type === 'PURCHASE' || oldEntry.entry_type === 'SALE')) {
            const oldTxType = oldEntry.entry_type === 'PURCHASE' ? 'EXPENSE' : 'INCOME';
            const txFallback = await client.query(
                `SELECT * FROM transactions
                 WHERE account_id = $1 AND type = $2 AND amount = $3 AND description LIKE $4
                 ORDER BY id DESC LIMIT 1`,
                [oldEntry.account_id || 1, oldTxType, Number(oldEntry.amount) || 0, `%${oldEntry.code}%`]
            );
            if (txFallback.rowCount > 0) linkedTx = txFallback.rows[0];
        }

        if (linkedTx) {
            const revChange = linkedTx.type === 'INCOME' ? -Number(linkedTx.amount) : Number(linkedTx.amount);
            await client.query('UPDATE accounts SET balance = balance + $1 WHERE id = $2', [revChange, linkedTx.account_id]);
        }

        let newTxId = linkedTx ? linkedTx.id : null;
        const txMeta = buildStockTransactionMeta(newType, sub, biz, newCode, newQty);

        if (txMeta && newAmt > 0) {
            if (linkedTx) {
                await client.query(
                    `UPDATE transactions
                     SET date = $1, type = $2, amount = $3, description = $4, category = $5, account_id = $6
                     WHERE id = $7`,
                    [newDate, txMeta.txType, newAmt, txMeta.description, txMeta.category, newAccId, linkedTx.id]
                );
                newTxId = linkedTx.id;
            } else {
                const insertedTx = await client.query(
                    `INSERT INTO transactions (date, type, amount, description, category, account_id)
                     VALUES ($1, $2, $3, $4, $5, $6) RETURNING id`,
                    [newDate, txMeta.txType, newAmt, txMeta.description, txMeta.category, newAccId]
                );
                newTxId = insertedTx.rows[0].id;
            }

            const newBalanceChange = txMeta.txType === 'INCOME' ? newAmt : -newAmt;
            await client.query('UPDATE accounts SET balance = balance + $1 WHERE id = $2', [newBalanceChange, newAccId]);
        } else if (linkedTx) {
            await client.query('DELETE FROM transactions WHERE id = $1', [linkedTx.id]);
            newTxId = null;
        }

        await client.query(
            `UPDATE stock_entries
             SET date = $1, code = $2, entry_type = $3, qty = $4, amount = $5, account_id = $6, notes = $7, transaction_id = $8
             WHERE id = $9`,
            [newDate, newCode, newType, newQty, newAmt, newAccId, newNotes, newTxId, id]
        );

        await client.query('COMMIT');
        res.json({ message: 'Entry updated!' });
    } catch (err) {
        await client.query('ROLLBACK');
        res.status(500).json({ error: err.message });
    } finally {
        client.release();
    }
});

app.delete('/api/erp/entries/:id', async (req, res) => {
    const client = await pool.connect();
    try {
        const entryId = req.params.id;
        await client.query('BEGIN');
        const entryRes = await client.query('SELECT * FROM stock_entries WHERE id = $1', [entryId]);
        if (entryRes.rowCount === 0) {
            await client.query('ROLLBACK');
            return res.status(404).json({ error: 'Entry not found' });
        }

        const entry = entryRes.rows[0];
        let deletedLinkedTx = false;

        if (entry.transaction_id) {
            const txRes = await client.query('SELECT * FROM transactions WHERE id = $1', [entry.transaction_id]);
            if (txRes.rowCount > 0) {
                const tx = txRes.rows[0];
                const revChange = tx.type === 'INCOME' ? -Number(tx.amount) : Number(tx.amount);
                await client.query('UPDATE accounts SET balance = balance + $1 WHERE id = $2', [revChange, tx.account_id]);
                await client.query('DELETE FROM transactions WHERE id = $1', [tx.id]);
                deletedLinkedTx = true;
            }
        }

        if (!deletedLinkedTx) {
            let balanceChange = 0;
            if (entry.entry_type === 'PURCHASE') {
                balanceChange = Number(entry.amount) || 0;
            } else if (entry.entry_type === 'SALE') {
                balanceChange = -(Number(entry.amount) || 0);
            }

            if (balanceChange !== 0) {
                await client.query('UPDATE accounts SET balance = balance + $1 WHERE id = $2', [balanceChange, entry.account_id]);
            }

            await client.query(
                'DELETE FROM transactions WHERE account_id = $1 AND amount = $2 AND description LIKE $3',
                [entry.account_id, entry.amount, `%${entry.code}%`]
            );
        }

        await client.query('DELETE FROM stock_entries WHERE id = $1', [entryId]);
        await client.query('COMMIT');

        res.json({ message: 'Entry deleted successfully!' });
    } catch (err) {
        await client.query('ROLLBACK');
        res.status(500).json({ error: err.message });
    } finally {
        client.release();
    }
});

if (require.main === module) {
    const PORT = process.env.PORT || 5000;
    ensureDatabase()
        .then(() => {
            app.listen(PORT, () => console.log(`Server running on port ${PORT}`));
        })
        .catch((err) => {
            console.error('Database initialization failed:', err.message);
            process.exit(1);
        });
}

module.exports = app;
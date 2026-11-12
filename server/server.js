const express = require('express');
const sqlite3 = require('sqlite3').verbose();
const cors = require('cors');
const bodyParser = require('body-parser');

const app = express();
const PORT = 5000;

app.use(cors());
app.use(express.json());
app.use(bodyParser.json());

const db = new sqlite3.Database('./database.db', (err) => {
    if (err) console.error('Database connection error:', err.message);
    else console.log('Connected to local SQLite database (database.db).');
});

db.serialize(() => {
    db.run(`CREATE TABLE IF NOT EXISTS category_budgets (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        category TEXT UNIQUE,
        budget_limit REAL DEFAULT 0
    )`);

    db.run(`CREATE TABLE IF NOT EXISTS accounts (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        name TEXT,
        balance REAL DEFAULT 0
    )`);

    db.run(`CREATE TABLE IF NOT EXISTS transactions (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        date TEXT,
        type TEXT,
        amount REAL,
        description TEXT,
        category TEXT,
        account_id INTEGER,
        FOREIGN KEY(account_id) REFERENCES accounts(id)
    )`);

    db.run(`CREATE TABLE IF NOT EXISTS bird_breeding_pairs (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        cage_no TEXT,
        male_code TEXT,
        female_code TEXT,
        mutation TEXT,
        start_date TEXT,
        notes TEXT
    )`);

    db.run(`CREATE TABLE IF NOT EXISTS bird_clutches (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        pair_id INTEGER,
        lay_date TEXT,
        total_eggs INTEGER,
        fertile_eggs INTEGER,
        dead_in_shell INTEGER,
        babies_hatched INTEGER,
        notes TEXT,
        FOREIGN KEY(pair_id) REFERENCES bird_breeding_pairs(id)
    )`);

    db.run(`CREATE TABLE IF NOT EXISTS stock_entries (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        date TEXT NOT NULL,
        code TEXT NOT NULL,
        entry_type TEXT NOT NULL, 
        qty INTEGER NOT NULL,
        amount REAL DEFAULT 0, 
        account_id INTEGER,
        business_type TEXT DEFAULT 'Store',
        sub_category TEXT DEFAULT 'Perfume',
        notes TEXT
    )`);

    const defaultAccounts = [
        'Wallet', 'B/Wallet', 'Indrive', 'Jazz Cash', 
        'Bond', 'Qurbani', 'Kameti', 'Money Box', 'Business',
        'Bank Account', 'Easypaisa', 'Meezan Bank', 'HBL Account', 'Store Drawer'
    ];

    defaultAccounts.forEach(acc => {
        db.run(`INSERT INTO accounts (name, balance) SELECT ?, 0 WHERE NOT EXISTS (SELECT 1 FROM accounts WHERE name = ?)`, [acc, acc]);
    });
});

// --- FINANCE ROUTES ---
app.get('/api/accounts', (req, res) => {
    db.all("SELECT * FROM accounts", [], (err, rows) => res.json({ accounts: rows }));
});
app.get('/api/transactions', (req, res) => {
    db.all("SELECT * FROM transactions ORDER BY date DESC, id DESC", [], (err, rows) => res.json({ transactions: rows }));
});

app.get('/api/budgets', (req, res) => {
    db.all("SELECT * FROM category_budgets", [], (err, rows) => res.json({ budgets: rows }));
});
app.post('/api/budgets', (req, res) => {
    const { category, budget_limit } = req.body;
    db.run(`INSERT INTO category_budgets (category, budget_limit) VALUES (?, ?) 
            ON CONFLICT(category) DO UPDATE SET budget_limit = ?`, 
        [category, Number(budget_limit) || 0, Number(budget_limit) || 0], () => {
        res.json({ message: "Budget saved!" });
    });
});

app.post('/api/transactions', (req, res) => {
    const { date, type, amount, description, category, account_id } = req.body;
    const numAmount = Number(amount) || 0;
    const accId = Number(account_id) || 1;
    db.run(`INSERT INTO transactions (date, type, amount, description, category, account_id) VALUES (?, ?, ?, ?, ?, ?)`, 
        [date || new Date().toISOString().split('T')[0], type || 'EXPENSE', numAmount, description || '', category || 'Others', accId], function(err) {
        const balanceChange = type === 'INCOME' ? numAmount : -numAmount;
        db.run(`UPDATE accounts SET balance = balance + ? WHERE id = ?`, [balanceChange, accId], () => res.json({ message: "Recorded!", id: this.lastID }));
    });
});

app.put('/api/transactions/:id', (req, res) => {
    const { id } = req.params;
    const { date, type, amount, description, category, account_id } = req.body;
    db.get("SELECT * FROM transactions WHERE id = ?", [id], (err, oldRow) => {
        if (!oldRow) return res.status(404).json({ error: "Not found" });
        const rev = oldRow.type === 'INCOME' ? -oldRow.amount : oldRow.amount;
        db.run(`UPDATE accounts SET balance = balance + ? WHERE id = ?`, [rev, oldRow.account_id], () => {
            const newAmt = Number(amount) || 0;
            const newChange = type === 'INCOME' ? newAmt : -newAmt;
            db.run(`UPDATE accounts SET balance = balance + ? WHERE id = ?`, [newChange, account_id], () => {
                db.run(`UPDATE transactions SET date=?, type=?, amount=?, description=?, category=?, account_id=? WHERE id=?`,
                    [date, type, newAmt, description, category, account_id, id], () => res.json({ message: "Updated!" }));
            });
        });
    });
});

app.delete('/api/transactions/:id', (req, res) => {
    db.get("SELECT * FROM transactions WHERE id = ?", [req.params.id], (err, row) => {
        if (!row) return res.status(404).json({ error: "Not found" });
        const rev = row.type === 'INCOME' ? -row.amount : row.amount;
        db.run(`UPDATE accounts SET balance = balance + ? WHERE id = ?`, [rev, row.account_id], () => {
            db.run("DELETE FROM transactions WHERE id = ?", [req.params.id], () => res.json({ message: "Deleted!" }));
        });
    });
});

app.post('/api/transfer', (req, res) => {
    const { date, amount, from_account_id, to_account_id, description } = req.body;
    const amt = Number(amount) || 0;
    db.run(`UPDATE accounts SET balance = balance - ? WHERE id = ?`, [amt, from_account_id], () => {
        db.run(`UPDATE accounts SET balance = balance + ? WHERE id = ?`, [amt, to_account_id], () => {
            const dt = date || new Date().toISOString().split('T')[0];
            db.run(`INSERT INTO transactions (date, type, amount, description, category, account_id) VALUES (?, 'EXPENSE', ?, ?, 'Transfer', ?)`, [dt, amt, `Out: ${description}`, from_account_id]);
            db.run(`INSERT INTO transactions (date, type, amount, description, category, account_id) VALUES (?, 'INCOME', ?, ?, 'Transfer', ?)`, [dt, amt, `In: ${description}`, to_account_id], () => res.json({ message: "Transferred!" }));
        });
    });
});

// --- BIRD BREEDING & CLUTCH ROUTES ---
app.get('/api/bird-breeding', (req, res) => {
    db.all("SELECT * FROM bird_breeding_pairs ORDER BY id DESC", [], (err, pairs) => {
        db.all("SELECT * FROM bird_clutches ORDER BY id DESC", [], (err2, clutches) => {
            res.json({ pairs, clutches });
        });
    });
});

app.post('/api/bird-breeding/pairs', (req, res) => {
    const { cage_no, male_code, female_code, mutation, start_date, notes } = req.body;
    db.run(`INSERT INTO bird_breeding_pairs (cage_no, male_code, female_code, mutation, start_date, notes) VALUES (?, ?, ?, ?, ?, ?)`,
        [cage_no || '', male_code || '', female_code || '', mutation || '', start_date || new Date().toISOString().split('T')[0], notes || ''], function(err) {
        res.json({ message: "Pair added!", id: this.lastID });
    });
});

app.delete('/api/bird-breeding/pairs/:id', (req, res) => {
    db.run(`DELETE FROM bird_breeding_pairs WHERE id = ?`, [req.params.id], () => {
        db.run(`DELETE FROM bird_clutches WHERE pair_id = ?`, [req.params.id], () => res.json({ message: "Deleted!" }));
    });
});

app.post('/api/bird-breeding/clutches', (req, res) => {
    const { pair_id, lay_date, total_eggs, fertile_eggs, dead_in_shell, babies_hatched, notes } = req.body;
    db.run(`INSERT INTO bird_clutches (pair_id, lay_date, total_eggs, fertile_eggs, dead_in_shell, babies_hatched, notes) VALUES (?, ?, ?, ?, ?, ?, ?)`,
        [pair_id, lay_date || new Date().toISOString().split('T')[0], Number(total_eggs) || 0, Number(fertile_eggs) || 0, Number(dead_in_shell) || 0, Number(babies_hatched) || 0, notes || ''], function(err) {
        res.json({ message: "Clutch recorded!" });
    });
});

app.delete('/api/bird-breeding/clutches/:id', (req, res) => {
    db.run(`DELETE FROM bird_clutches WHERE id = ?`, [req.params.id], () => res.json({ message: "Deleted!" }));
});

// --- MASTER STOCK & ENTRIES ---
app.get('/api/erp/items', (req, res) => {
    db.all("SELECT * FROM stock_entries", [], (err, entries) => {
        if (err) return res.status(500).json({ error: err.message });

        const uniqueMap = new Map();
        entries.forEach(e => {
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

        const processedItems = items.map(item => {
            const itemEntries = entries.filter(e => e.code === item.code && e.business_type === item.business_type && e.sub_category === item.sub_category);
            const pur = itemEntries.filter(e => e.entry_type === 'PURCHASE');
            const sale = itemEntries.filter(e => e.entry_type === 'SALE');
            const death = itemEntries.filter(e => e.entry_type === 'DEATH');
            const shared = itemEntries.filter(e => e.entry_type === 'SHARED_EXPENSE');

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
    });
});

app.post('/api/erp/entries', (req, res) => {
    const { date, code, entry_type, qty, amount, account_id, notes, business_type, sub_category } = req.body;
    const numQty = Number(qty) || 0;
    const numAmt = Number(amount) || 0;
    const dt = date || new Date().toISOString().split('T')[0];
    const accId = Number(account_id) || 1;
    const biz = business_type || 'Store';
    const sub = biz === 'Store' ? (sub_category || 'Perfume') : biz;

    db.run(`INSERT INTO stock_entries (date, code, entry_type, qty, amount, account_id, business_type, sub_category, notes) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [dt, code, entry_type, numQty, numAmt, accId, biz, sub, notes || ''], function(err) {
        if (err) return res.status(500).json({ error: err.message });

        if (entry_type === 'PURCHASE' && numAmt > 0) {
            db.run(`UPDATE accounts SET balance = balance - ? WHERE id = ?`, [numAmt, accId]);
            db.run(`INSERT INTO transactions (date, type, amount, description, category, account_id) VALUES (?, 'EXPENSE', ?, ?, ?, ?)`,
                [dt, numAmt, `Purchase (${sub}): ${code} (Qty: ${numQty})`, biz, accId]);
        } else if (entry_type === 'SALE' && numAmt > 0) {
            db.run(`UPDATE accounts SET balance = balance + ? WHERE id = ?`, [numAmt, accId]);
            db.run(`INSERT INTO transactions (date, type, amount, description, category, account_id) VALUES (?, 'INCOME', ?, ?, ?, ?)`,
                [dt, numAmt, `Sale (${sub}): ${code} (Qty: ${numQty})`, biz, accId]);
        }
        res.json({ message: "Entry added!" });
    });
});

app.post('/api/erp/shared-expense', (req, res) => {
    const { date, expense_type, title, total_amount, account_id, business_type, sub_category, selected_codes } = req.body;
    const totalAmt = Number(total_amount) || 0;
    const dt = date || new Date().toISOString().split('T')[0];
    const accId = Number(account_id) || 1;
    const biz = business_type || 'Store';
    const sub = biz === 'Store' ? (sub_category || 'Perfume') : biz;
    const expType = expense_type || 'Medicine';

    db.all("SELECT * FROM stock_entries", [], (err, entries) => {
        if (err) return res.status(500).json({ error: err.message });

        const uniqueCodes = new Set();
        entries.forEach(e => {
            if (e.business_type === biz && e.sub_category === sub) {
                uniqueCodes.add(e.code);
            }
        });

        let targetCodes = selected_codes && selected_codes.length > 0 ? selected_codes : Array.from(uniqueCodes);

        if (targetCodes.length === 0) {
            return res.status(400).json({ error: "Pehle is category mein koi item code add karein!" });
        }

        const sharePerCode = totalAmt / targetCodes.length;

        targetCodes.forEach(code => {
            db.run(`INSERT INTO stock_entries (date, code, entry_type, qty, amount, account_id, business_type, sub_category, notes) VALUES (?, ?, 'SHARED_EXPENSE', 0, ?, ?, ?, ?, ?)`,
                [dt, code, sharePerCode, accId, biz, sub, `[${expType}] ${title}`]);
        });

        if (totalAmt > 0) {
            db.run(`UPDATE accounts SET balance = balance - ? WHERE id = ?`, [totalAmt, accId]);
            db.run(`INSERT INTO transactions (date, type, amount, description, category, account_id) VALUES (?, 'EXPENSE', ?, ?, ?, ?)`,
                [dt, totalAmt, `${expType} (${sub}): ${title} (Divided on ${targetCodes.join(', ')})`, biz, accId]);
        }

        res.json({ message: "Expense divided successfully!" });
    });
});

app.put('/api/erp/entries/:id', (req, res) => {
    const { id } = req.params;
    const { date, code, entry_type, qty, amount, account_id, notes } = req.body;
    db.run(`UPDATE stock_entries SET date=?, code=?, entry_type=?, qty=?, amount=?, account_id=?, notes=? WHERE id=?`,
        [date, code, entry_type, Number(qty) || 0, Number(amount) || 0, account_id, notes, id], () => {
        res.json({ message: "Entry updated!" });
    });
});

// FIXED DELETE ROUTE FOR STOCK ENTRIES (Reverses account balance & deletes linked transaction)
app.delete('/api/erp/entries/:id', (req, res) => {
    const entryId = req.params.id;
    db.get("SELECT * FROM stock_entries WHERE id = ?", [entryId], (err, entry) => {
        if (!entry) return res.status(404).json({ error: "Entry not found" });

        let balanceChange = 0;
        if (entry.entry_type === 'PURCHASE') {
            balanceChange = Number(entry.amount) || 0; 
        } else if (entry.entry_type === 'SALE') {
            balanceChange = -(Number(entry.amount) || 0); 
        }

        if (balanceChange !== 0) {
            db.run(`UPDATE accounts SET balance = balance + ? WHERE id = ?`, [balanceChange, entry.account_id]);
        }

        db.run(`DELETE FROM transactions WHERE account_id = ? AND amount = ? AND description LIKE ?`, 
            [entry.account_id, entry.amount, `%${entry.code}%`]);

        db.run(`DELETE FROM stock_entries WHERE id = ?`, [entryId], () => {
            res.json({ message: "Entry deleted successfully!" });
        });
    });
});

app.listen(PORT, () => console.log(`Server running at http://localhost:${PORT}`));
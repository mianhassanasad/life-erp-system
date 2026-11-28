import { useState, useEffect } from 'react';
import FinanceModule from './components/FinanceModule';
import StockModule from './components/StockModule';
import TransactionModal from './modals/TransactionModal';
import EntryModal from './modals/EntryModal';
import SharedModal from './modals/SharedModal';
import BudgetModal from './modals/BudgetModal';
import PairModal from './modals/PairModal';
import ClutchModal from './modals/ClutchModal';

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000';

function App() {
  const [activeModule, setActiveModule] = useState('dashboard');
  const [financeTab, setFinanceTab] = useState('transactions');
  const [businessTab, setBusinessTab] = useState('Store');
  const [storeSubCategory, setStoreSubCategory] = useState('Perfume');
  const [bizSubView, setBizSubView] = useState('stock');
  const [birdSubTab, setBirdSubTab] = useState('stock');
  const [isMobile, setIsMobile] = useState(
    typeof window !== 'undefined' ? window.innerWidth <= 640 : false
  );
  
  const [accounts, setAccounts] = useState([]);
  const [transactions, setTransactions] = useState([]);
  const [budgets, setBudgets] = useState([]);
  const [stockItems, setStockItems] = useState([]);
  const [stockEntries, setStockEntries] = useState([]);
  const [birdPairs, setBirdPairs] = useState([]);
  const [birdClutches, setBirdClutches] = useState([]);
  
  // Modals state
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [isTransferModalOpen, setIsTransferModalOpen] = useState(false);
  const [isEntryModalOpen, setIsEntryModalOpen] = useState(false);
  const [isSharedModalOpen, setIsSharedModalOpen] = useState(false);
  const [isAccountModalOpen, setIsAccountModalOpen] = useState(false);
  const [isViewModalOpen, setIsViewModalOpen] = useState(false);
  const [isBudgetModalOpen, setIsBudgetModalOpen] = useState(false);
  const [isPairModalOpen, setIsPairModalOpen] = useState(false);
  const [isClutchModalOpen, setIsClutchModalOpen] = useState(false);
  
  const [selectedAccount, setSelectedAccount] = useState(null);
  const [editingTransaction, setEditingTransaction] = useState(null);
  const [editingEntry, setEditingEntry] = useState(null);
  const [viewingItem, setViewingItem] = useState(null);
  const [selectedPairForClutch, setSelectedPairForClutch] = useState(null);

  const [filterCategory, setFilterCategory] = useState('ALL');
  const [reportMonth, setReportMonth] = useState(new Date().toISOString().slice(0, 7));

  const storeCategories = ['Perfume', 'Candles', 'Customized Gifts', 'Clothes Men', 'Clothes Women'];
  const expenseCategories = ['Home', 'My', 'Harram', 'Safa', 'S', 'Bike', 'Outing', 'Grocery', 'Birds', 'Goat Farming', 'Store', 'Others'];
  const incomeCategories = ['Salary', 'Bird Business', 'Goat Farming', 'Store', 'Gift', 'Freelancing', 'Loan', 'Others'];

  const [formData, setFormData] = useState({ date: new Date().toISOString().split('T')[0], type: 'EXPENSE', amount: '', description: '', category: 'Home', account_id: '1' });
  const [transferForm, setTransferForm] = useState({ date: new Date().toISOString().split('T')[0], amount: '', from_account_id: '1', to_account_id: '2', description: '' });
  
  const [entryForm, setEntryForm] = useState({ date: new Date().toISOString().split('T')[0], code: '', entry_type: 'PURCHASE', qty: 1, amount: '', account_id: '1', notes: '' });
  const [sharedForm, setSharedForm] = useState({ date: new Date().toISOString().split('T')[0], expense_type: 'Medicine', title: '', total_amount: '', account_id: '1', selected_codes: [] });
  const [budgetForm, setBudgetForm] = useState({ month: new Date().toISOString().slice(0, 7), category: 'Harram', budget_limit: '' });
  const [pairForm, setPairForm] = useState({ cage_no: '', male_code: '', female_code: '', mutation: '', start_date: new Date().toISOString().split('T')[0], notes: '' });
  const [clutchForm, setClutchForm] = useState({ lay_date: new Date().toISOString().split('T')[0], total_eggs: '', fertile_eggs: '', dead_in_shell: '', babies_hatched: '', notes: '' });

  const fetchData = () => {
    fetch(`${API_URL}/api/accounts`).then(r => r.json()).then(d => {
      const accs = d.accounts || [];
      setAccounts(accs);
      if (accs.length > 0) {
        const defId = accs[0].id.toString();
        setFormData(p => ({ ...p, account_id: p.account_id || defId }));
        setTransferForm(p => ({ ...p, from_account_id: defId, to_account_id: accs[1] ? accs[1].id.toString() : defId }));
        setEntryForm(p => ({ ...p, account_id: p.account_id || defId }));
        setSharedForm(p => ({ ...p, account_id: p.account_id || defId }));
      }
    }).catch(() => {});

    fetch(`${API_URL}/api/transactions`).then(r => r.json()).then(d => setTransactions(d.transactions || [])).catch(() => {});
    fetch(`${API_URL}/api/budgets`).then(r => r.json()).then(d => setBudgets(d.budgets || [])).catch(() => {});
    fetch(`${API_URL}/api/bird-breeding`).then(r => r.json()).then(d => {
      setBirdPairs(d.pairs || []);
      setBirdClutches(d.clutches || []);
    }).catch(() => {});
    fetch(`${API_URL}/api/erp/items`).then(r => r.json()).then(d => {
      setStockItems(d.items || []);
      setStockEntries(d.entries || []);
    }).catch(() => {});
  };

  useEffect(() => {
    fetchData();
    const handleResize = () => setIsMobile(window.innerWidth <= 640);
    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, []);

  const openBudgetModal = () => {
    setBudgetForm(prev => ({
      ...prev,
      month: reportMonth || new Date().toISOString().slice(0, 7)
    }));
    setIsBudgetModalOpen(true);
  };

  const totalIncome = transactions.filter(t => t.type === 'INCOME').reduce((acc, c) => acc + (Number(c.amount) || 0), 0);
  const totalExpense = transactions.filter(t => t.type === 'EXPENSE').reduce((acc, c) => acc + (Number(c.amount) || 0), 0);
  const totalBalance = totalIncome - totalExpense;

  const currentSubCat = businessTab === 'Store' ? storeSubCategory : businessTab;
  const filteredItems = stockItems.filter(i => i.business_type === businessTab && i.sub_category === currentSubCat);
  const filteredEntries = stockEntries.filter(e => e.business_type === businessTab && e.sub_category === currentSubCat);
  const birdStockItems = stockItems.filter(i => i.business_type === 'Bird Business');

  return (
    <div className="app-container">
      <header
        className="header"
        style={isMobile ? { flexDirection: 'column', alignItems: 'flex-start', gap: '8px' } : undefined}
      >
        <div className="header-title" onClick={() => setActiveModule('dashboard')} style={{ cursor: 'pointer' }}>
          <h1>Life ERP System</h1>
          <span>Professional Master Stock & Finance Suite</span>
        </div>
        <div style={{ color: '#9ca3af', fontSize: '13px' }}>Welcome, Mian Hassan</div>
      </header>

      <div className="tabs-bar" style={{ marginBottom: isMobile ? '16px' : '24px' }}>
        <button onClick={() => setActiveModule('dashboard')} className={`tab-btn ${activeModule === 'dashboard' ? 'active' : ''}`}>🏠 Main Hub</button>
        <button onClick={() => setActiveModule('finance')} className={`tab-btn ${activeModule === 'finance' ? 'active' : ''}`}>💳 Accounts & Finance</button>
        <button onClick={() => setActiveModule('business')} className={`tab-btn ${activeModule === 'business' ? 'active' : ''}`}>📊 Master Stock Sheet</button>
      </div>

      {activeModule === 'dashboard' && (
        <div
          className="summary-grid"
          style={{ gridTemplateColumns: isMobile ? '1fr' : 'repeat(2, minmax(0, 1fr))', gap: isMobile ? '12px' : '16px' }}
        >
          <div className="card" onClick={() => setActiveModule('finance')} style={{ cursor: 'pointer', textAlign: 'left', borderLeft: '4px solid #38bdf8' }}>
            <h3 style={{ margin: '0 0 8px 0' }}>Accounts & Wallets</h3>
            <span style={{ color: '#38bdf8', fontWeight: 'bold', display: 'block', overflowWrap: 'anywhere' }}>Net Balance: Rs. {totalBalance.toLocaleString()} →</span>
          </div>
          <div className="card" onClick={() => setActiveModule('business')} style={{ cursor: 'pointer', textAlign: 'left', borderLeft: '4px solid #34d399' }}>
            <h3 style={{ margin: '0 0 8px 0' }}>Master Stock Sheet</h3>
            <span style={{ color: '#34d399', fontWeight: 'bold', display: 'block', overflowWrap: 'anywhere' }}>Total Items: {stockItems.length} →</span>
          </div>
        </div>
      )}

      {activeModule === 'finance' && (
        <FinanceModule 
          financeTab={financeTab} setFinanceTab={setFinanceTab}
          totalIncome={totalIncome} totalExpense={totalExpense} totalBalance={totalBalance}
          setIsBudgetModalOpen={openBudgetModal} setIsTransferModalOpen={setIsTransferModalOpen}
          setIsModalOpen={setIsModalOpen} setEditingTransaction={setEditingTransaction} setFormData={setFormData}
          accounts={accounts} transactions={transactions} expenseCategories={expenseCategories}
          filterCategory={filterCategory} setFilterCategory={setFilterCategory} budgets={budgets}
          reportMonth={reportMonth} setReportMonth={setReportMonth} exportToCSV={() => {
            const monthTransactions = transactions.filter(t => t.date.startsWith(reportMonth));
            let csvContent = "data:text/csv;charset=utf-8,Date,Type,Category,Amount,Account,Description\n";
            monthTransactions.forEach(t => {
              const accObj = accounts.find(a => a.id === t.account_id);
              csvContent += `"${t.date}","${t.type}","${t.category}",${t.amount},"${accObj ? accObj.name : 'Wallet'}","${t.description || ''}"\n`;
            });
            const link = document.createElement("a");
            link.setAttribute("href", encodeURI(csvContent));
            link.setAttribute("download", `Monthly_Expense_Report_${reportMonth}.csv`);
            document.body.appendChild(link);
            link.click();
            document.body.removeChild(link);
          }}
          setSelectedAccount={setSelectedAccount} setIsAccountModalOpen={setIsAccountModalOpen} fetchData={fetchData}
        />
      )}

      {activeModule === 'business' && (
        <StockModule 
          businessTab={businessTab} setBusinessTab={setBusinessTab}
          storeCategories={storeCategories} storeSubCategory={storeSubCategory} setStoreSubCategory={setStoreSubCategory}
          birdSubTab={birdSubTab} setBirdSubTab={setBirdSubTab} bizSubView={bizSubView} setBizSubView={setBizSubView}
          setIsSharedModalOpen={setIsSharedModalOpen} setIsEntryModalOpen={setIsEntryModalOpen}
          setEditingEntry={setEditingEntry} setEntryForm={setEntryForm} accounts={accounts} currentSubCat={currentSubCat}
          filteredItems={filteredItems} filteredEntries={filteredEntries} birdPairs={birdPairs} birdClutches={birdClutches}
          birdStockItems={birdStockItems} setIsPairModalOpen={setIsPairModalOpen} setSelectedPairForClutch={setSelectedPairForClutch}
          setIsClutchModalOpen={setIsClutchModalOpen} setViewingItem={setViewingItem} setIsViewModalOpen={setIsViewModalOpen}
          handleDeleteEntry={(id) => { if(window.confirm("Delete entry?")) fetch(`${API_URL}/api/erp/entries/${id}`, { method: 'DELETE' }).then(fetchData); }}
          fetchData={fetchData}
        />
      )}

      {/* MODALS */}
      <TransactionModal 
        isOpen={isModalOpen} onClose={() => setIsModalOpen(false)} editingTransaction={editingTransaction}
        formData={formData} setFormData={setFormData} accounts={accounts} expenseCategories={expenseCategories} incomeCategories={incomeCategories}
        onSubmit={e => {
          e.preventDefault();
          const url = editingTransaction ? `${API_URL}/api/transactions/${editingTransaction.id}` : `${API_URL}/api/transactions`;
          fetch(url, { method: editingTransaction ? 'PUT' : 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(formData) })
            .then(() => { setIsModalOpen(false); fetchData(); });
        }}
      />

      <EntryModal 
        isOpen={isEntryModalOpen} onClose={() => setIsEntryModalOpen(false)} editingEntry={editingEntry}
        entryForm={entryForm} setEntryForm={setEntryForm} currentSubCat={currentSubCat} accounts={accounts}
        onSubmit={e => {
          e.preventDefault();
          const url = editingEntry ? `${API_URL}/api/erp/entries/${editingEntry.id}` : `${API_URL}/api/erp/entries`;
          fetch(url, {
            method: editingEntry ? 'PUT' : 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ ...entryForm, code: entryForm.code.toUpperCase(), business_type: businessTab, sub_category: currentSubCat })
          }).then(() => { setIsEntryModalOpen(false); setEditingEntry(null); fetchData(); });
        }}
      />

      <SharedModal 
        isOpen={isSharedModalOpen} onClose={() => setIsSharedModalOpen(false)} sharedForm={sharedForm}
        setSharedForm={setSharedForm} currentSubCat={currentSubCat} filteredItems={filteredItems} accounts={accounts}
        onSubmit={e => {
          e.preventDefault();
          fetch(`${API_URL}/api/erp/shared-expense`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ ...sharedForm, business_type: businessTab, sub_category: currentSubCat })
          }).then(r => r.json()).then(res => {
            if (res.error) alert(res.error);
            else { setIsSharedModalOpen(false); fetchData(); }
          });
        }}
      />

      <BudgetModal 
        isOpen={isBudgetModalOpen} onClose={() => setIsBudgetModalOpen(false)} budgetForm={budgetForm}
        setBudgetForm={setBudgetForm} expenseCategories={expenseCategories}
        onSubmit={e => {
          e.preventDefault();
          const payload = {
            ...budgetForm,
            month: budgetForm.month || reportMonth || new Date().toISOString().slice(0, 7)
          };
          fetch(`${API_URL}/api/budgets`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(payload) })
            .then(() => { setIsBudgetModalOpen(false); fetchData(); });
        }}
      />

      <PairModal 
        isOpen={isPairModalOpen} onClose={() => setIsPairModalOpen(false)} pairForm={pairForm}
        setPairForm={setPairForm} birdStockItems={birdStockItems}
        onSubmit={e => {
          e.preventDefault();
          fetch(`${API_URL}/api/bird-breeding/pairs`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(pairForm) })
            .then(() => { setIsPairModalOpen(false); fetchData(); });
        }}
      />

      <ClutchModal 
        isOpen={isClutchModalOpen} onClose={() => setIsClutchModalOpen(false)} clutchForm={clutchForm}
        setClutchForm={setClutchForm} selectedPairForClutch={selectedPairForClutch}
        onSubmit={e => {
          e.preventDefault();
          fetch(`${API_URL}/api/bird-breeding/clutches`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ ...clutchForm, pair_id: selectedPairForClutch.id }) })
            .then(() => { setIsClutchModalOpen(false); fetchData(); });
        }}
      />

      {isTransferModalOpen && (
        <div className="modal-overlay">
          <div className="modal-content">
            <h3 style={{ marginTop: 0 }}>Transfer</h3>
            <form onSubmit={e => {
              e.preventDefault();
              fetch(`${API_URL}/api/transfer`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(transferForm) })
                .then(() => { setIsTransferModalOpen(false); fetchData(); });
            }}>
              <div className="grid-2">
                <div className="form-group"><label>From</label>
                  <select value={transferForm.from_account_id} onChange={e => setTransferForm({ ...transferForm, from_account_id: e.target.value })} className="form-control">
                    {accounts.map(acc => <option key={acc.id} value={acc.id}>{acc.name}</option>)}
                  </select>
                </div>
                <div className="form-group"><label>To</label>
                  <select value={transferForm.to_account_id} onChange={e => setTransferForm({ ...transferForm, to_account_id: e.target.value })} className="form-control">
                    {accounts.map(acc => <option key={acc.id} value={acc.id}>{acc.name}</option>)}
                  </select>
                </div>
              </div>
              <div className="form-group"><label>Amount</label><input type="number" required value={transferForm.amount} onChange={e => setTransferForm({ ...transferForm, amount: e.target.value })} className="form-control" /></div>
              <div style={{ display: 'flex', flexDirection: isMobile ? 'column' : 'row', gap: '10px', marginTop: '16px' }}>
                <button type="button" onClick={() => setIsTransferModalOpen(false)} className="btn-primary" style={{ background: '#374151', flex: 1 }}>Cancel</button>
                <button type="submit" className="btn-primary" style={{ flex: 1, background: '#38bdf8' }}>Transfer</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {isAccountModalOpen && selectedAccount && (
        <div className="modal-overlay">
          <div className="modal-content" style={{ maxWidth: '600px' }}>
            <h3 style={{ marginTop: 0, color: '#38bdf8' }}>{selectedAccount.name} - Ledger</h3>
            <div style={{ maxHeight: '300px', overflowY: 'auto' }}>
              {transactions.filter(t => t.account_id === selectedAccount.id).map(t => (
                <div
                  key={t.id}
                  className="transaction-item"
                  style={{
                    marginBottom: '6px',
                    flexDirection: isMobile ? 'column' : 'row',
                    alignItems: isMobile ? 'flex-start' : 'center',
                    gap: isMobile ? '6px' : '12px'
                  }}
                >
                  <div style={{ minWidth: 0, overflowWrap: 'anywhere' }}>
                    <strong>{t.description || t.category}</strong> <span style={{ fontSize: '11px', color: '#9ca3af' }}>({t.date})</span>
                  </div>
                  <span style={{ color: t.type === 'INCOME' ? '#34d399' : '#f87171', fontWeight: 'bold', whiteSpace: isMobile ? 'normal' : 'nowrap' }}>
                    {t.type === 'INCOME' ? '+' : '-'} Rs. {t.amount}
                  </span>
                </div>
              ))}
            </div>
            <button onClick={() => setIsAccountModalOpen(false)} className="btn-primary" style={{ width: '100%', marginTop: '12px', background: '#374151' }}>Close</button>
          </div>
        </div>
      )}
    </div>
  );
}

export default App;
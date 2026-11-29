import { useState, useEffect, useCallback, useRef } from 'react';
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
  const [udhaarRecords, setUdhaarRecords] = useState([]);

  const [isLoadingData, setIsLoadingData] = useState(false);
  const [syncError, setSyncError] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [toast, setToast] = useState(null);
  const [confirmState, setConfirmState] = useState({
    isOpen: false,
    title: '',
    message: '',
    confirmLabel: 'Confirm',
    onConfirm: null
  });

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
  const restoreInputRef = useRef(null);

  const storeCategories = ['Perfume', 'Candles', 'Customized Gifts', 'Clothes Men', 'Clothes Women'];
  const expenseCategories = ['Home', 'My', 'Harram', 'Safa', 'S', 'Bike', 'Outing', 'Grocery', 'Birds', 'Goat Farming', 'Store', 'Udhaar', 'Others'];
  const incomeCategories = ['Salary', 'Bird Business', 'Goat Farming', 'Store', 'Gift', 'Freelancing', 'Loan', 'Udhaar', 'Others'];

  const [formData, setFormData] = useState({ date: new Date().toISOString().split('T')[0], type: 'EXPENSE', amount: '', description: '', category: 'Home', account_id: '1' });
  const [transferForm, setTransferForm] = useState({ date: new Date().toISOString().split('T')[0], amount: '', from_account_id: '1', to_account_id: '2', description: '' });
  const [entryForm, setEntryForm] = useState({ date: new Date().toISOString().split('T')[0], code: '', entry_type: 'PURCHASE', qty: 1, amount: '', account_id: '1', notes: '' });
  const [sharedForm, setSharedForm] = useState({ date: new Date().toISOString().split('T')[0], expense_type: 'Medicine', title: '', total_amount: '', account_id: '1', selected_codes: [] });
  const [budgetForm, setBudgetForm] = useState({ month: new Date().toISOString().slice(0, 7), category: 'Harram', budget_limit: '' });
  const [pairForm, setPairForm] = useState({ cage_no: '', male_code: '', female_code: '', mutation: '', start_date: new Date().toISOString().split('T')[0], notes: '' });
  const [clutchForm, setClutchForm] = useState({ lay_date: new Date().toISOString().split('T')[0], total_eggs: '', fertile_eggs: '', dead_in_shell: '', babies_hatched: '', notes: '' });

  const showToast = useCallback((message, type = 'success') => {
    setToast({ id: Date.now(), message, type });
  }, []);

  useEffect(() => {
    if (!toast) return;
    const timer = setTimeout(() => setToast(null), 3200);
    return () => clearTimeout(timer);
  }, [toast]);

  const requestConfirm = ({ title, message, confirmLabel = 'Delete', onConfirm }) => {
    setConfirmState({ isOpen: true, title, message, confirmLabel, onConfirm });
  };

  const closeConfirm = () => {
    setConfirmState({ isOpen: false, title: '', message: '', confirmLabel: 'Confirm', onConfirm: null });
  };

  const validatePositiveNumber = (val, label, allowZero = false) => {
    const num = Number(val);
    if (val === '' || val === null || Number.isNaN(num)) {
      showToast(`${label} enter karein.`, 'error');
      return false;
    }
    if (allowZero ? num < 0 : num <= 0) {
      showToast(allowZero ? `${label} negative nahi ho sakta.` : `${label} 0 se zyada hona chahiye.`, 'error');
      return false;
    }
    return true;
  };

  const fetchData = useCallback(async () => {
    setIsLoadingData(true);
    setSyncError('');
    try {
      const [accRes, txRes, budRes, birdRes, erpRes, udhRes] = await Promise.all([
        fetch(`${API_URL}/api/accounts`),
        fetch(`${API_URL}/api/transactions`),
        fetch(`${API_URL}/api/budgets`),
        fetch(`${API_URL}/api/bird-breeding`),
        fetch(`${API_URL}/api/erp/items`),
        fetch(`${API_URL}/api/udhaar`)
      ]);

      if (!accRes.ok || !txRes.ok || !budRes.ok || !birdRes.ok || !erpRes.ok) {
        throw new Error('Server se data load karne mein masla aaya.');
      }

      const [accData, txData, budData, birdData, erpData] = await Promise.all([
        accRes.json(),
        txRes.json(),
        budRes.json(),
        birdRes.json(),
        erpRes.json()
      ]);

      if (udhRes.ok) {
        const udhData = await udhRes.json();
        setUdhaarRecords(udhData.records || []);
      }

      const accs = accData.accounts || [];
      setAccounts(accs);
      if (accs.length > 0) {
        const defId = accs[0].id.toString();
        setFormData(p => ({ ...p, account_id: p.account_id || defId }));
        setTransferForm(p => ({ ...p, from_account_id: defId, to_account_id: accs[1] ? accs[1].id.toString() : defId }));
        setEntryForm(p => ({ ...p, account_id: p.account_id || defId }));
        setSharedForm(p => ({ ...p, account_id: p.account_id || defId }));
      }

      setTransactions(txData.transactions || []);
      setBudgets(budData.budgets || []);
      setBirdPairs(birdData.pairs || []);
      setBirdClutches(birdData.clutches || []);
      setStockItems(erpData.items || []);
      setStockEntries(erpData.entries || []);
    } catch (err) {
      setSyncError(err.message || 'Network error: data sync nahi ho saka.');
    } finally {
      setIsLoadingData(false);
    }
  }, []);

  useEffect(() => {
    fetchData();
    if ('serviceWorker' in navigator) {
      navigator.serviceWorker.register('/sw.js').catch(() => {});
    }
    const handleResize = () => setIsMobile(window.innerWidth <= 640);
    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, [fetchData]);

  const openBudgetModal = () => {
    setBudgetForm(prev => ({ ...prev, month: reportMonth || new Date().toISOString().slice(0, 7) }));
    setIsBudgetModalOpen(true);
  };

  const exportJSONBackup = () => {
    const backupPayload = {
      exportedAt: new Date().toISOString(),
      app: 'Life ERP System',
      accounts,
      transactions,
      budgets,
      stock_entries: stockEntries,
      udhaar_records: udhaarRecords
    };
    const blob = new Blob([JSON.stringify(backupPayload, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `Life_ERP_Backup_${new Date().toISOString().slice(0, 10)}.json`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
    showToast('JSON backup download ho gaya.');
  };

  const handleRestoreJSON = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setIsSubmitting(true);
    try {
      const parsed = JSON.parse(await file.text());
      const res = await fetch(`${API_URL}/api/backup/restore`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(parsed)
      });
      if (!res.ok) throw new Error('JSON restore fail ho gaya.');
      showToast('Backup restore ho gaya.');
      await fetchData();
    } catch (err) {
      showToast(err.message || 'Restore mein masla aaya.', 'error');
    } finally {
      setIsSubmitting(false);
      if (restoreInputRef.current) restoreInputRef.current.value = '';
    }
  };

  const totalIncome = transactions.filter(t => t.type === 'INCOME').reduce((acc, c) => acc + (Number(c.amount) || 0), 0);
  const totalExpense = transactions.filter(t => t.type === 'EXPENSE').reduce((acc, c) => acc + (Number(c.amount) || 0), 0);
  const totalBalance = totalIncome - totalExpense;

  const currentSubCat = businessTab === 'Store' ? storeSubCategory : businessTab;
  const filteredItems = stockItems.filter(i => i.business_type === businessTab && i.sub_category === currentSubCat);
  const filteredEntries = stockEntries.filter(e => e.business_type === businessTab && e.sub_category === currentSubCat);
  const birdStockItems = stockItems.filter(i => i.business_type === 'Bird Business');

  return (
    <div className="app-container" style={{ paddingBottom: isMobile ? '76px' : '24px' }}>
      {toast && (
        <div
          role="status"
          style={{
            position: 'fixed',
            top: '16px',
            right: '16px',
            zIndex: 2000,
            background: toast.type === 'error' ? '#7f1d1d' : '#064e3b',
            color: toast.type === 'error' ? '#fecaca' : '#d1fae5',
            border: `1px solid ${toast.type === 'error' ? '#f87171' : '#34d399'}`,
            padding: '10px 14px',
            borderRadius: '8px',
            fontSize: '13px',
            fontWeight: 'bold',
            boxShadow: '0 8px 24px rgba(0, 0, 0, 0.45)',
            maxWidth: 'calc(100vw - 32px)'
          }}
        >
          {toast.type === 'error' ? '⚠️ ' : '✅ '}
          {toast.message}
        </div>
      )}

      <header className="header" style={isMobile ? { flexDirection: 'column', alignItems: 'flex-start', gap: '10px' } : undefined}>
        <div className="header-title" onClick={() => setActiveModule('dashboard')} style={{ cursor: 'pointer' }}>
          <h1>Life ERP System</h1>
          <span>Professional Master Stock & Finance Suite</span>
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap', width: isMobile ? '100%' : 'auto', justifyContent: isMobile ? 'space-between' : 'flex-end' }}>
          <span style={{ color: '#9ca3af', fontSize: '13px' }}>Welcome, Mian Hassan</span>
          <div style={{ display: 'flex', gap: '6px' }}>
            <button type="button" onClick={exportJSONBackup} className="btn-primary" style={{ background: '#1f2937', color: '#38bdf8', border: '1px solid #374151', fontSize: '12px', padding: '6px 10px' }}>
              💾 Backup
            </button>
            <input ref={restoreInputRef} type="file" accept="application/json,.json" onChange={handleRestoreJSON} style={{ display: 'none' }} />
            <button type="button" disabled={isSubmitting} onClick={() => restoreInputRef.current?.click()} className="btn-primary" style={{ background: '#1f2937', color: '#34d399', border: '1px solid #374151', fontSize: '12px', padding: '6px 10px' }}>
              ♻️ Restore
            </button>
          </div>
        </div>
      </header>

      {syncError && (
        <div style={{ background: '#450a0a', border: '1px solid #ef4444', color: '#fecaca', padding: '10px 14px', borderRadius: '8px', marginBottom: '14px', display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '10px', flexWrap: 'wrap', fontSize: '13px' }}>
          <span>⚠️ {syncError}</span>
          <button type="button" onClick={fetchData} disabled={isLoadingData} className="btn-primary" style={{ background: '#ef4444', color: '#fff', fontSize: '12px', padding: '6px 12px' }}>
            {isLoadingData ? 'Syncing...' : 'Retry'}
          </button>
        </div>
      )}

      <div className="tabs-bar" style={{ marginBottom: isMobile ? '16px' : '24px' }}>
        <button onClick={() => setActiveModule('dashboard')} className={`tab-btn ${activeModule === 'dashboard' ? 'active' : ''}`}>🏠 Main Hub</button>
        <button onClick={() => setActiveModule('finance')} className={`tab-btn ${activeModule === 'finance' ? 'active' : ''}`}>💳 Accounts & Finance</button>
        <button onClick={() => setActiveModule('business')} className={`tab-btn ${activeModule === 'business' ? 'active' : ''}`}>📊 Master Stock Sheet</button>
        {isLoadingData && <span style={{ fontSize: '12px', color: '#9ca3af', alignSelf: 'center', marginLeft: 'auto' }}>Syncing...</span>}
      </div>

      {activeModule === 'dashboard' && (
        <div className="summary-grid" style={{ gridTemplateColumns: isMobile ? '1fr' : 'repeat(2, minmax(0, 1fr))', gap: isMobile ? '12px' : '16px' }}>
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
          reportMonth={reportMonth} setReportMonth={setReportMonth}
          exportToCSV={() => {
            const monthTransactions = transactions.filter(t => t.date.startsWith(reportMonth));
            let csvContent = 'data:text/csv;charset=utf-8,Date,Type,Category,Amount,Account,Description\n';
            monthTransactions.forEach(t => {
              const accObj = accounts.find(a => a.id === t.account_id);
              csvContent += `"${t.date}","${t.type}","${t.category}",${t.amount},"${accObj ? accObj.name : 'Wallet'}","${t.description || ''}"\n`;
            });
            const link = document.createElement('a');
            link.setAttribute('href', encodeURI(csvContent));
            link.setAttribute('download', `Monthly_Expense_Report_${reportMonth}.csv`);
            document.body.appendChild(link);
            link.click();
            document.body.removeChild(link);
            showToast(`CSV report (${reportMonth}) export ho gayi.`);
          }}
          setSelectedAccount={setSelectedAccount} setIsAccountModalOpen={setIsAccountModalOpen}
          udhaarRecords={udhaarRecords} fetchData={fetchData} showToast={showToast}
          onRequestDeleteTransaction={(t) => {
            requestConfirm({
              title: 'Delete Transaction',
              message: `"${t.description || t.category}" (Rs. ${Number(t.amount).toLocaleString()}) delete karna chahtay hain?`,
              confirmLabel: 'Delete',
              onConfirm: async () => {
                setIsSubmitting(true);
                try {
                  const res = await fetch(`${API_URL}/api/transactions/${t.id}`, { method: 'DELETE' });
                  if (!res.ok) throw new Error('Transaction delete nahi ho saki.');
                  showToast('Transaction delete ho gayi.');
                  await fetchData();
                } catch (err) {
                  showToast(err.message || 'Delete mein error aaya.', 'error');
                } finally {
                  setIsSubmitting(false);
                  closeConfirm();
                }
              }
            });
          }}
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
          fetchData={fetchData} showToast={showToast}
          handleDeleteEntry={(id) => {
            requestConfirm({
              title: 'Delete Stock Entry',
              message: 'Kya aap waqai is stock entry ko delete karna chahtay hain?',
              confirmLabel: 'Delete',
              onConfirm: async () => {
                setIsSubmitting(true);
                try {
                  const res = await fetch(`${API_URL}/api/erp/entries/${id}`, { method: 'DELETE' });
                  if (!res.ok) throw new Error('Entry delete nahi ho saki.');
                  showToast('Entry delete ho gayi.');
                  await fetchData();
                } catch (err) {
                  showToast(err.message || 'Delete mein error aaya.', 'error');
                } finally {
                  setIsSubmitting(false);
                  closeConfirm();
                }
              }
            });
          }}
          onRequestDeletePair={(pair) => {
            requestConfirm({
              title: 'Delete Breeding Pair',
              message: `Cage #${pair.cage_no} (${pair.male_code} × ${pair.female_code}) pair delete karna chahtay hain?`,
              confirmLabel: 'Delete',
              onConfirm: async () => {
                setIsSubmitting(true);
                try {
                  const res = await fetch(`${API_URL}/api/bird-breeding/pairs/${pair.id}`, { method: 'DELETE' });
                  if (!res.ok) throw new Error('Pair delete nahi ho saka.');
                  showToast('Breeding pair delete ho gaya.');
                  await fetchData();
                } catch (err) {
                  showToast(err.message || 'Delete mein error aaya.', 'error');
                } finally {
                  setIsSubmitting(false);
                  closeConfirm();
                }
              }
            });
          }}
          onRequestDeleteClutch={(clutch) => {
            requestConfirm({
              title: 'Delete Clutch Record',
              message: `${clutch.lay_date} ki clutch entry delete karna chahtay hain?`,
              confirmLabel: 'Delete',
              onConfirm: async () => {
                setIsSubmitting(true);
                try {
                  const res = await fetch(`${API_URL}/api/bird-breeding/clutches/${clutch.id}`, { method: 'DELETE' });
                  if (!res.ok) throw new Error('Clutch delete nahi ho saki.');
                  showToast('Clutch record delete ho gaya.');
                  await fetchData();
                } catch (err) {
                  showToast(err.message || 'Delete mein error aaya.', 'error');
                } finally {
                  setIsSubmitting(false);
                  closeConfirm();
                }
              }
            });
          }}
        />
      )}

      {/* MODALS */}
      <TransactionModal
        isOpen={isModalOpen} onClose={() => setIsModalOpen(false)} editingTransaction={editingTransaction}
        formData={formData} setFormData={setFormData} accounts={accounts} expenseCategories={expenseCategories} incomeCategories={incomeCategories}
        isSubmitting={isSubmitting}
        onSubmit={async e => {
          e.preventDefault();
          if (isSubmitting || !validatePositiveNumber(formData.amount, 'Amount', false)) return;
          setIsSubmitting(true);
          try {
            const url = editingTransaction ? `${API_URL}/api/transactions/${editingTransaction.id}` : `${API_URL}/api/transactions`;
            const res = await fetch(url, {
              method: editingTransaction ? 'PUT' : 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify(formData)
            });
            if (!res.ok) throw new Error('Transaction save nahi ho saki.');
            showToast(editingTransaction ? 'Transaction update ho gayi.' : 'Transaction save ho gayi.');
            setIsModalOpen(false);
            await fetchData();
          } catch (err) {
            showToast(err.message || 'Save karte waqt error aaya.', 'error');
          } finally {
            setIsSubmitting(false);
          }
        }}
      />

      <EntryModal
        isOpen={isEntryModalOpen} onClose={() => setIsEntryModalOpen(false)} editingEntry={editingEntry}
        entryForm={entryForm} setEntryForm={setEntryForm} currentSubCat={currentSubCat} accounts={accounts}
        isSubmitting={isSubmitting}
        onSubmit={async e => {
          e.preventDefault();
          if (isSubmitting) return;
          if (!entryForm.code || !entryForm.code.trim()) {
            showToast('Item/Ring code zaroori hai.', 'error');
            return;
          }
          if (!validatePositiveNumber(entryForm.qty, 'Quantity', false)) return;
          if (!validatePositiveNumber(entryForm.amount, 'Amount', true)) return;
          setIsSubmitting(true);
          try {
            const url = editingEntry ? `${API_URL}/api/erp/entries/${editingEntry.id}` : `${API_URL}/api/erp/entries`;
            const res = await fetch(url, {
              method: editingEntry ? 'PUT' : 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({ ...entryForm, code: entryForm.code.trim().toUpperCase(), business_type: businessTab, sub_category: currentSubCat })
            });
            if (!res.ok) throw new Error('Entry save nahi ho saki.');
            showToast(editingEntry ? 'Entry update ho gayi.' : 'Entry save ho gayi.');
            setIsEntryModalOpen(false);
            setEditingEntry(null);
            await fetchData();
          } catch (err) {
            showToast(err.message || 'Entry save karne mein masla aaya.', 'error');
          } finally {
            setIsSubmitting(false);
          }
        }}
      />

      <SharedModal
        isOpen={isSharedModalOpen} onClose={() => setIsSharedModalOpen(false)} sharedForm={sharedForm}
        setSharedForm={setSharedForm} currentSubCat={currentSubCat} filteredItems={filteredItems} accounts={accounts}
        isSubmitting={isSubmitting}
        onSubmit={async e => {
          e.preventDefault();
          if (isSubmitting || !validatePositiveNumber(sharedForm.total_amount, 'Total Amount', false)) return;
          setIsSubmitting(true);
          try {
            const r = await fetch(`${API_URL}/api/erp/shared-expense`, {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({ ...sharedForm, business_type: businessTab, sub_category: currentSubCat })
            });
            const res = await r.json();
            if (!r.ok || res.error) showToast(res.error || 'Shared expense save nahi ho saka.', 'error');
            else {
              showToast('Shared expense divide aur save ho gaya.');
              setIsSharedModalOpen(false);
              await fetchData();
            }
          } catch (err) {
            showToast(err.message || 'Shared expense mein error aaya.', 'error');
          } finally {
            setIsSubmitting(false);
          }
        }}
      />

      <BudgetModal
        isOpen={isBudgetModalOpen} onClose={() => setIsBudgetModalOpen(false)} budgetForm={budgetForm}
        setBudgetForm={setBudgetForm} expenseCategories={expenseCategories} isSubmitting={isSubmitting}
        onSubmit={async e => {
          e.preventDefault();
          if (isSubmitting || !validatePositiveNumber(budgetForm.budget_limit, 'Budget Limit', true)) return;
          setIsSubmitting(true);
          try {
            const payload = { ...budgetForm, month: budgetForm.month || reportMonth || new Date().toISOString().slice(0, 7) };
            const res = await fetch(`${API_URL}/api/budgets`, {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify(payload)
            });
            if (!res.ok) throw new Error('Budget save nahi ho saka.');
            showToast(`Budget (${payload.month}) save ho gaya.`);
            setIsBudgetModalOpen(false);
            await fetchData();
          } catch (err) {
            showToast(err.message || 'Budget save karne mein masla aaya.', 'error');
          } finally {
            setIsSubmitting(false);
          }
        }}
      />

      <PairModal
        isOpen={isPairModalOpen} onClose={() => setIsPairModalOpen(false)} pairForm={pairForm}
        setPairForm={setPairForm} birdStockItems={birdStockItems} isSubmitting={isSubmitting}
        onSubmit={async e => {
          e.preventDefault();
          if (isSubmitting) return;
          setIsSubmitting(true);
          try {
            const res = await fetch(`${API_URL}/api/bird-breeding/pairs`, {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify(pairForm)
            });
            if (!res.ok) throw new Error('Pair add nahi ho saka.');
            showToast('Breeding pair add ho gaya.');
            setIsPairModalOpen(false);
            await fetchData();
          } catch (err) {
            showToast(err.message || 'Pair save karne mein error aaya.', 'error');
          } finally {
            setIsSubmitting(false);
          }
        }}
      />

      <ClutchModal
        isOpen={isClutchModalOpen} onClose={() => setIsClutchModalOpen(false)} clutchForm={clutchForm}
        setClutchForm={setClutchForm} selectedPairForClutch={selectedPairForClutch} isSubmitting={isSubmitting}
        onSubmit={async e => {
          e.preventDefault();
          if (isSubmitting || !validatePositiveNumber(clutchForm.total_eggs, 'Total Eggs', true)) return;
          setIsSubmitting(true);
          try {
            const res = await fetch(`${API_URL}/api/bird-breeding/clutches`, {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({ ...clutchForm, pair_id: selectedPairForClutch.id })
            });
            if (!res.ok) throw new Error('Clutch record nahi ho saka.');
            showToast('Clutch record save ho gaya.');
            setIsClutchModalOpen(false);
            await fetchData();
          } catch (err) {
            showToast(err.message || 'Clutch save karne mein error aaya.', 'error');
          } finally {
            setIsSubmitting(false);
          }
        }}
      />

      {isViewModalOpen && viewingItem && (
        <div className="modal-overlay" style={{ zIndex: 1400 }}>
          <div className="modal-content" style={{ maxWidth: '440px', textAlign: 'left' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '12px', borderBottom: '1px solid #1f2937', paddingBottom: '10px' }}>
              <h3 style={{ margin: 0, color: '#38bdf8', fontSize: '16px' }}>Item Summary — {viewingItem.code}</h3>
              <button type="button" onClick={() => { setIsViewModalOpen(false); setViewingItem(null); }} style={{ background: 'none', border: 'none', color: '#9ca3af', cursor: 'pointer', fontSize: '18px' }}>✕</button>
            </div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '8px', fontSize: '13px', color: '#d1d5db' }}>
              <div><strong style={{ color: '#9ca3af' }}>Category:</strong> {viewingItem.sub_category || viewingItem.business_type}</div>
              <div><strong style={{ color: '#9ca3af' }}>Stock Qty:</strong> <span style={{ color: '#34d399', fontWeight: 'bold' }}>{viewingItem.stock}</span></div>
              <div><strong style={{ color: '#9ca3af' }}>Purchase:</strong> {viewingItem.purchase_date} (Rs. {Number(viewingItem.purchase_price || 0).toLocaleString()})</div>
              <div><strong style={{ color: '#9ca3af' }}>Sale:</strong> {viewingItem.sale_date && viewingItem.sale_date !== '-' ? `${viewingItem.sale_date} (Rs. {Number(viewingItem.sale_price || 0).toLocaleString()})` : 'Not Sold Yet'}</div>
              <div><strong style={{ color: '#9ca3af' }}>Shared Cost:</strong> <span style={{ color: '#f59e0b' }}>Rs. {Math.round(Number(viewingItem.shared_amount) || 0).toLocaleString()}</span></div>
              <div><strong style={{ color: '#9ca3af' }}>Total Cost:</strong> Rs. {Number(viewingItem.purchase_amount || 0).toLocaleString()}</div>
              <div><strong style={{ color: '#9ca3af' }}>Net Profit:</strong> <span style={{ color: (Number(viewingItem.net_profit) || 0) >= 0 ? '#34d399' : '#f87171', fontWeight: 'bold' }}>Rs. {Math.round(Number(viewingItem.net_profit) || 0).toLocaleString()}</span></div>
            </div>
            <button type="button" onClick={() => { setIsViewModalOpen(false); setViewingItem(null); }} className="btn-primary" style={{ width: '100%', marginTop: '16px', background: '#374151' }}>Close</button>
          </div>
        </div>
      )}

      {isTransferModalOpen && (
        <div className="modal-overlay">
          <div className="modal-content">
            <h3 style={{ marginTop: 0 }}>Transfer</h3>
            <form onSubmit={async e => {
              e.preventDefault();
              if (isSubmitting || !validatePositiveNumber(transferForm.amount, 'Amount', false)) return;
              if (transferForm.from_account_id === transferForm.to_account_id) {
                showToast('From aur To account alag hone chahiye.', 'error');
                return;
              }
              setIsSubmitting(true);
              try {
                const res = await fetch(`${API_URL}/api/transfer`, {
                  method: 'POST',
                  headers: { 'Content-Type': 'application/json' },
                  body: JSON.stringify(transferForm)
                });
                if (!res.ok) throw new Error('Transfer complete nahi ho saka.');
                showToast('Transfer mukammal ho gaya.');
                setIsTransferModalOpen(false);
                await fetchData();
              } catch (err) {
                showToast(err.message || 'Transfer mein error aaya.', 'error');
              } finally {
                setIsSubmitting(false);
              }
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
                <button type="submit" disabled={isSubmitting} className="btn-primary" style={{ flex: 1, background: '#38bdf8' }}>{isSubmitting ? 'Saving...' : 'Transfer'}</button>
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
                <div key={t.id} className="transaction-item" style={{ marginBottom: '6px', flexDirection: isMobile ? 'column' : 'row', alignItems: isMobile ? 'flex-start' : 'center', gap: isMobile ? '6px' : '12px' }}>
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

      {confirmState.isOpen && (
        <div className="modal-overlay" style={{ zIndex: 1500 }}>
          <div className="modal-content" style={{ maxWidth: '400px' }}>
            <h3 style={{ marginTop: 0, color: '#f87171' }}>{confirmState.title}</h3>
            <p style={{ color: '#d1d5db', fontSize: '14px', lineHeight: 1.5 }}>{confirmState.message}</p>
            <div style={{ display: 'flex', flexDirection: isMobile ? 'column' : 'row', gap: '10px', marginTop: '18px' }}>
              <button type="button" onClick={closeConfirm} disabled={isSubmitting} className="btn-primary" style={{ background: '#374151', flex: 1 }}>Cancel</button>
              <button type="button" onClick={() => confirmState.onConfirm && confirmState.onConfirm()} disabled={isSubmitting} className="btn-primary" style={{ background: '#ef4444', color: '#fff', flex: 1 }}>
                {isSubmitting ? 'Processing...' : confirmState.confirmLabel}
              </button>
            </div>
          </div>
        </div>
      )}

      {isMobile && (
        <nav
          aria-label="Mobile Navigation"
          style={{
            position: 'fixed',
            bottom: '58px',
            left: '10px',
            right: '10px',
            zIndex: 1200,
            background: '#0b0f19',
            border: '1px solid #374151',
            borderRadius: '12px',
            display: 'grid',
            gridTemplateColumns: 'repeat(4, minmax(0, 1fr))',
            gap: '6px',
            padding: '6px',
            boxShadow: '0 8px 24px rgba(0, 0, 0, 0.65)'
          }}
        >
          <button
            type="button"
            onClick={() => setActiveModule('dashboard')}
            style={{
              background: activeModule === 'dashboard' ? 'rgba(56, 189, 248, 0.16)' : '#111827',
              border: 'none',
              borderRadius: '8px',
              color: activeModule === 'dashboard' ? '#38bdf8' : '#d1d5db',
              fontSize: '11px',
              fontWeight: 'bold',
              padding: '8px 4px',
              cursor: 'pointer',
              touchAction: 'manipulation'
            }}
          >
            🏠 Hub
          </button>
          <button
            type="button"
            onClick={() => setActiveModule('finance')}
            style={{
              background: activeModule === 'finance' ? 'rgba(52, 211, 153, 0.16)' : '#111827',
              border: 'none',
              borderRadius: '8px',
              color: activeModule === 'finance' ? '#34d399' : '#d1d5db',
              fontSize: '11px',
              fontWeight: 'bold',
              padding: '8px 4px',
              cursor: 'pointer',
              touchAction: 'manipulation'
            }}
          >
            💳 Finance
          </button>
          <button
            type="button"
            onClick={() => setActiveModule('business')}
            style={{
              background: activeModule === 'business' ? 'rgba(250, 204, 21, 0.16)' : '#111827',
              border: 'none',
              borderRadius: '8px',
              color: activeModule === 'business' ? '#facc15' : '#d1d5db',
              fontSize: '11px',
              fontWeight: 'bold',
              padding: '8px 4px',
              cursor: 'pointer',
              touchAction: 'manipulation'
            }}
          >
            📊 Stock
          </button>
          <button
            type="button"
            onClick={() => {
              if (activeModule === 'business') {
                setEditingEntry(null);
                setIsEntryModalOpen(true);
              } else {
                setEditingTransaction(null);
                setIsModalOpen(true);
              }
            }}
            style={{
              background: '#10b981',
              border: 'none',
              borderRadius: '8px',
              color: '#030712',
              fontSize: '11px',
              fontWeight: 'bold',
              padding: '8px 4px',
              cursor: 'pointer',
              touchAction: 'manipulation'
            }}
          >
            + Add
          </button>
        </nav>
      )}
    </div>
  );
}

export default App;
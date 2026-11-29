import { useState, useEffect } from 'react';

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000';

function getPreviousMonthStr(monthStr) {
  if (!monthStr || !/^\d{4}-\d{2}$/.test(monthStr)) return '';
  const [year, month] = monthStr.split('-').map(Number);
  const d = new Date(year, month - 2, 1);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
}

export default function FinanceModule({
  financeTab, setFinanceTab, totalIncome, totalExpense, totalBalance,
  setIsBudgetModalOpen, setIsTransferModalOpen, setIsModalOpen, setEditingTransaction,
  setFormData, accounts, transactions, expenseCategories, filterCategory, setFilterCategory,
  budgets, reportMonth, setReportMonth, exportToCSV, setSelectedAccount, setIsAccountModalOpen,
  onRequestDeleteTransaction, udhaarRecords = [], fetchData, showToast
}) {
  const [isMobile, setIsMobile] = useState(
    typeof window !== 'undefined' ? window.innerWidth <= 640 : false
  );
  const [budgetMonth, setBudgetMonth] = useState(
    reportMonth || new Date().toISOString().slice(0, 7)
  );
  const [searchQuery, setSearchQuery] = useState('');
  const [filterType, setFilterType] = useState('ALL');
  const [dateFrom, setDateFrom] = useState('');
  const [dateTo, setDateTo] = useState('');

  // Udhaar state
  const [udhaarFilter, setUdhaarFilter] = useState('ALL');
  const [udhaarForm, setUdhaarForm] = useState({
    udhaar_type: 'GIVEN',
    person_name: '',
    phone: '',
    date: new Date().toISOString().split('T')[0],
    due_date: '',
    total_amount: '',
    account_id: accounts[0]?.id.toString() || '1',
    notes: '',
    affect_account: true
  });
  const [paymentModalRec, setPaymentModalRec] = useState(null);
  const [paymentForm, setPaymentForm] = useState({
    date: new Date().toISOString().split('T')[0],
    amount: '',
    account_id: accounts[0]?.id.toString() || '1',
    notes: ''
  });
  const [isSavingUdhaar, setIsSavingUdhaar] = useState(false);

  useEffect(() => {
    const handleResize = () => setIsMobile(window.innerWidth <= 640);
    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, []);

  useEffect(() => {
    if (reportMonth) setBudgetMonth(reportMonth);
  }, [reportMonth]);

  useEffect(() => {
    if (accounts.length > 0) {
      const defId = accounts[0].id.toString();
      setUdhaarForm(p => ({ ...p, account_id: p.account_id || defId }));
      setPaymentForm(p => ({ ...p, account_id: p.account_id || defId }));
    }
  }, [accounts]);

  const normalizedSearch = searchQuery.trim().toLowerCase();
  const displayedTransactions = transactions.filter(t => {
    if (filterCategory !== 'ALL' && t.category !== filterCategory) return false;
    if (filterType !== 'ALL' && t.type !== filterType) return false;
    if (dateFrom && t.date && t.date < dateFrom) return false;
    if (dateTo && t.date && t.date > dateTo) return false;
    if (normalizedSearch) {
      const accObj = accounts.find(a => a.id === t.account_id);
      const accName = accObj ? accObj.name.toLowerCase() : 'wallet';
      const desc = (t.description || '').toLowerCase();
      const cat = (t.category || '').toLowerCase();
      const dt = (t.date || '').toLowerCase();
      if (!desc.includes(normalizedSearch) && !cat.includes(normalizedSearch) && !accName.includes(normalizedSearch) && !dt.includes(normalizedSearch)) {
        return false;
      }
    }
    return true;
  });

  const prevMonthStr = getPreviousMonthStr(reportMonth);
  const currentMonthIncome = transactions
    .filter(t => t.type === 'INCOME' && t.date && t.date.startsWith(reportMonth))
    .reduce((s, t) => s + (Number(t.amount) || 0), 0);
  const currentMonthExpense = transactions
    .filter(t => t.type === 'EXPENSE' && t.date && t.date.startsWith(reportMonth))
    .reduce((s, t) => s + (Number(t.amount) || 0), 0);
  const prevMonthExpense = prevMonthStr
    ? transactions
        .filter(t => t.type === 'EXPENSE' && t.date && t.date.startsWith(prevMonthStr))
        .reduce((s, t) => s + (Number(t.amount) || 0), 0)
    : 0;
  const momDiff = currentMonthExpense - prevMonthExpense;
  const momPct = prevMonthExpense > 0 ? Math.round((momDiff / prevMonthExpense) * 100) : null;

  // Udhaar calculations
  const totalReceivable = udhaarRecords
    .filter(r => r.udhaar_type === 'GIVEN')
    .reduce((s, r) => s + Math.max(0, (Number(r.total_amount) || 0) - (Number(r.paid_amount) || 0)), 0);
  const totalPayable = udhaarRecords
    .filter(r => r.udhaar_type === 'TAKEN')
    .reduce((s, r) => s + Math.max(0, (Number(r.total_amount) || 0) - (Number(r.paid_amount) || 0)), 0);

  const displayedUdhaar = udhaarRecords.filter(r => {
    if (udhaarFilter === 'GIVEN') return r.udhaar_type === 'GIVEN';
    if (udhaarFilter === 'TAKEN') return r.udhaar_type === 'TAKEN';
    if (udhaarFilter === 'PENDING') return (Number(r.total_amount) || 0) > (Number(r.paid_amount) || 0);
    return true;
  });

  const handleCreateUdhaar = async (e) => {
    e.preventDefault();
    if (isSavingUdhaar) return;
    if (!udhaarForm.person_name.trim()) {
      showToast && showToast('Person / party ka naam likhein.', 'error');
      return;
    }
    if (!udhaarForm.total_amount || Number(udhaarForm.total_amount) <= 0) {
      showToast && showToast('Amount 0 se zyada hona chahiye.', 'error');
      return;
    }
    setIsSavingUdhaar(true);
    try {
      const res = await fetch(`${API_URL}/api/udhaar`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ...udhaarForm, person_name: udhaarForm.person_name.trim() })
      });
      if (!res.ok) throw new Error('Udhaar save nahi ho saka.');
      showToast && showToast('Udhaar record save ho gaya.');
      setUdhaarForm(p => ({ ...p, person_name: '', phone: '', due_date: '', total_amount: '', notes: '' }));
      fetchData && await fetchData();
    } catch (err) {
      showToast && showToast(err.message || 'Udhaar save mein error aaya.', 'error');
    } finally {
      setIsSavingUdhaar(false);
    }
  };

  const handleAddPayment = async (e) => {
    e.preventDefault();
    if (!paymentModalRec || isSavingUdhaar) return;
    const rem = Math.max(0, (Number(paymentModalRec.total_amount) || 0) - (Number(paymentModalRec.paid_amount) || 0));
    const amt = Number(paymentForm.amount);
    if (!amt || amt <= 0) {
      showToast && showToast('Payment amount 0 se zyada hona chahiye.', 'error');
      return;
    }
    if (amt > rem) {
      showToast && showToast(`Baqi udhaar Rs. ${rem.toLocaleString()} hai, us se zyada nahi ho sakta.`, 'error');
      return;
    }
    setIsSavingUdhaar(true);
    try {
      const res = await fetch(`${API_URL}/api/udhaar/${paymentModalRec.id}/payment`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(paymentForm)
      });
      if (!res.ok) throw new Error('Payment save nahi ho saki.');
      showToast && showToast('Udhaar payment record ho gayi.');
      setPaymentModalRec(null);
      setPaymentForm(p => ({ ...p, amount: '', notes: '' }));
      fetchData && await fetchData();
    } catch (err) {
      showToast && showToast(err.message || 'Payment mein error aaya.', 'error');
    } finally {
      setIsSavingUdhaar(false);
    }
  };

  const handleDeleteUdhaar = async (id) => {
    if (isSavingUdhaar) return;
    setIsSavingUdhaar(true);
    try {
      const res = await fetch(`${API_URL}/api/udhaar/${id}`, { method: 'DELETE' });
      if (!res.ok) throw new Error('Udhaar delete nahi ho saka.');
      showToast && showToast('Udhaar record delete ho gaya.');
      fetchData && await fetchData();
    } catch (err) {
      showToast && showToast(err.message || 'Delete mein error aaya.', 'error');
    } finally {
      setIsSavingUdhaar(false);
    }
  };

  const openQuickAdd = () => {
    setEditingTransaction(null);
    setFormData({
      date: new Date().toISOString().split('T')[0],
      type: 'EXPENSE',
      amount: '',
      description: '',
      category: 'Home',
      account_id: accounts[0]?.id.toString() || '1'
    });
    setIsModalOpen(true);
  };

  const barMax = Math.max(currentMonthIncome, currentMonthExpense, 1);

  return (
    <div style={{ maxWidth: '100%', overflowX: 'clip' }}>
      <div
        className="header"
        style={{
          marginBottom: '16px',
          padding: isMobile ? '12px 14px' : '12px 16px',
          flexDirection: isMobile ? 'column' : 'row',
          alignItems: isMobile ? 'stretch' : 'center',
          gap: '10px'
        }}
      >
        <span style={{ fontSize: '15px', color: '#34d399', fontWeight: 'bold' }}>Accounts & Finance Ledger</span>
        <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap', width: isMobile ? '100%' : 'auto' }}>
          <button
            onClick={() => setIsBudgetModalOpen(true)}
            className="btn-primary"
            style={{ background: '#f59e0b', color: '#030712', fontSize: '12px', padding: '8px 12px', flex: isMobile ? '1 1 calc(50% - 4px)' : '0 0 auto' }}
          >
            ⚙️ Set Budgets
          </button>
          <button
            onClick={() => setIsTransferModalOpen(true)}
            className="btn-primary"
            style={{ background: '#38bdf8', fontSize: '12px', padding: '8px 12px', flex: isMobile ? '1 1 calc(50% - 4px)' : '0 0 auto' }}
          >
            ⇄ Transfer
          </button>
          <button
            onClick={openQuickAdd}
            className="btn-primary"
            style={{ fontSize: '12px', padding: '8px 12px', flex: isMobile ? '1 1 100%' : '0 0 auto' }}
          >
            + Quick Add
          </button>
        </div>
      </div>

      <div className="summary-grid" style={{ marginBottom: '20px', gridTemplateColumns: isMobile ? '1fr' : 'repeat(3, minmax(0, 1fr))' }}>
        <div className="card"><span className="label">Total Income</span><span className="value" style={{ color: '#34d399' }}>Rs. {totalIncome.toLocaleString()}</span></div>
        <div className="card"><span className="label">Total Expenses</span><span className="value" style={{ color: '#f87171' }}>Rs. {totalExpense.toLocaleString()}</span></div>
        <div className="card"><span className="label">Net Balance</span><span className="value" style={{ color: '#38bdf8' }}>Rs. {totalBalance.toLocaleString()}</span></div>
      </div>

      <div className="tabs-bar" style={{ gap: '10px', marginBottom: '16px', marginTop: 0 }}>
        <button onClick={() => setFinanceTab('transactions')} className={`tab-btn ${financeTab === 'transactions' ? 'active' : ''}`}>Transactions</button>
        <button onClick={() => setFinanceTab('udhaar')} className={`tab-btn ${financeTab === 'udhaar' ? 'active' : ''}`}>🤝 Udhaar Ledger</button>
        <button onClick={() => setFinanceTab('budgets')} className={`tab-btn ${financeTab === 'budgets' ? 'active' : ''}`}>🎯 Budgets</button>
        <button onClick={() => setFinanceTab('report')} className={`tab-btn ${financeTab === 'report' ? 'active' : ''}`}>📊 Report & Export</button>
        <button onClick={() => setFinanceTab('accounts')} className={`tab-btn ${financeTab === 'accounts' ? 'active' : ''}`}>Wallets</button>
      </div>

      {financeTab === 'transactions' && (
        <div>
          <div
            style={{
              display: 'flex',
              flexDirection: isMobile ? 'column' : 'row',
              alignItems: isMobile ? 'stretch' : 'center',
              gap: '10px',
              marginBottom: '16px',
              background: '#111827',
              padding: '10px 14px',
              borderRadius: '8px',
              flexWrap: 'wrap'
            }}
          >
            <input
              type="text"
              value={searchQuery}
              onChange={e => setSearchQuery(e.target.value)}
              placeholder="🔎 Search notes, category, wallet..."
              className="form-control"
              style={{ flex: '1 1 180px', maxWidth: isMobile ? '100%' : '230px' }}
            />
            <select
              value={filterType}
              onChange={e => setFilterType(e.target.value)}
              className="form-control"
              style={{ maxWidth: isMobile ? '100%' : '150px' }}
            >
              <option value="ALL">All Types</option>
              <option value="EXPENSE">Expense Only</option>
              <option value="INCOME">Income Only</option>
            </select>
            <select
              value={filterCategory}
              onChange={e => setFilterCategory(e.target.value)}
              className="form-control"
              style={{ maxWidth: isMobile ? '100%' : '170px' }}
            >
              <option value="ALL">All Categories</option>
              {expenseCategories.map(c => <option key={c} value={c}>{c}</option>)}
            </select>
            <input type="date" value={dateFrom} onChange={e => setDateFrom(e.target.value)} className="form-control" style={{ maxWidth: isMobile ? '100%' : '150px' }} title="From Date" />
            <input type="date" value={dateTo} onChange={e => setDateTo(e.target.value)} className="form-control" style={{ maxWidth: isMobile ? '100%' : '150px' }} title="To Date" />
            {(dateFrom || dateTo || filterCategory !== 'ALL' || filterType !== 'ALL' || searchQuery) && (
              <button
                type="button"
                onClick={() => { setDateFrom(''); setDateTo(''); setFilterCategory('ALL'); setFilterType('ALL'); setSearchQuery(''); }}
                style={{ background: '#374151', color: '#f3f4f6', border: 'none', padding: '8px 10px', borderRadius: '6px', cursor: 'pointer', fontSize: '12px' }}
              >
                Reset
              </button>
            )}
          </div>

          {displayedTransactions.length === 0 ? (
            <div className="card" style={{ textAlign: 'center', padding: '28px 16px' }}>
              <p style={{ margin: '0 0 12px 0', color: '#9ca3af', fontSize: '14px' }}>
                {transactions.length === 0 ? 'Abhi koi transaction record nahi hai.' : 'Is filter ya search ke mutabiq koi transaction nahi mili.'}
              </p>
              <button type="button" onClick={openQuickAdd} className="btn-primary" style={{ fontSize: '12px' }}>+ Add Transaction</button>
            </div>
          ) : (
            displayedTransactions.map(t => {
              const accObj = accounts.find(a => a.id === t.account_id);
              return (
                <div
                  key={t.id}
                  className="transaction-item"
                  style={{
                    display: 'flex',
                    flexDirection: isMobile ? 'column' : 'row',
                    justifyContent: 'space-between',
                    alignItems: isMobile ? 'stretch' : 'center',
                    gap: isMobile ? '10px' : '12px'
                  }}
                >
                  <div style={{ minWidth: 0 }}>
                    <div style={{ display: 'flex', alignItems: 'center', flexWrap: 'wrap', gap: '6px', marginBottom: '4px' }}>
                      <h4 style={{ margin: 0, color: '#f3f4f6', overflowWrap: 'anywhere' }}>{t.description || t.category}</h4>
                      <span className="badge" style={{ marginLeft: 0 }}>{t.category}</span>
                    </div>
                    <p style={{ margin: 0 }}>{t.date} • <span style={{ color: '#38bdf8' }}>{accObj ? accObj.name : 'Wallet'}</span></p>
                  </div>
                  <div style={{ display: 'flex', alignItems: 'center', justifyContent: isMobile ? 'space-between' : 'flex-end', flexWrap: 'wrap', gap: '8px' }}>
                    <span style={{ fontWeight: 'bold', color: t.type === 'INCOME' ? '#34d399' : '#f87171', whiteSpace: isMobile ? 'normal' : 'nowrap' }}>
                      {t.type === 'INCOME' ? '+' : '-'} Rs. {Number(t.amount).toLocaleString()}
                    </span>
                    <div style={{ display: 'flex', gap: '8px' }}>
                      <button
                        onClick={() => {
                          setEditingTransaction(t);
                          setFormData({ date: t.date, type: t.type, amount: t.amount, description: t.description, category: t.category, account_id: t.account_id.toString() });
                          setIsModalOpen(true);
                        }}
                        style={{ background: '#38bdf8', border: 'none', padding: '6px 10px', borderRadius: '6px', cursor: 'pointer', color: '#030712', fontWeight: 'bold', fontSize: '12px' }}
                      >
                        ✏️ Edit
                      </button>
                      <button
                        onClick={() => onRequestDeleteTransaction && onRequestDeleteTransaction(t)}
                        style={{ background: '#f87171', border: 'none', padding: '6px 10px', borderRadius: '6px', cursor: 'pointer', color: '#030712', fontWeight: 'bold', fontSize: '12px' }}
                      >
                        🗑️
                      </button>
                    </div>
                  </div>
                </div>
              );
            })
          )}
        </div>
      )}

      {financeTab === 'udhaar' && (
        <div>
          <div className="summary-grid" style={{ marginBottom: '16px', gridTemplateColumns: isMobile ? '1fr' : 'repeat(2, minmax(0, 1fr))' }}>
            <div className="card" style={{ borderLeft: '4px solid #34d399', textAlign: 'left' }}>
              <span className="label">Udhaar Diya (Lena Hai / Receivable)</span>
              <span className="value" style={{ color: '#34d399' }}>Rs. {totalReceivable.toLocaleString()}</span>
            </div>
            <div className="card" style={{ borderLeft: '4px solid #f87171', textAlign: 'left' }}>
              <span className="label">Udhaar Liya (Dena Hai / Payable)</span>
              <span className="value" style={{ color: '#f87171' }}>Rs. {totalPayable.toLocaleString()}</span>
            </div>
          </div>

          <form onSubmit={handleCreateUdhaar} className="card" style={{ textAlign: 'left', marginBottom: '16px', padding: '14px' }}>
            <h4 style={{ margin: '0 0 12px 0', color: '#38bdf8' }}>+ Naya Udhaar Record (Liya / Diya)</h4>
            <div className="grid-2" style={{ gridTemplateColumns: isMobile ? '1fr' : 'repeat(3, minmax(0, 1fr))', gap: '10px' }}>
              <div className="form-group">
                <label>Type</label>
                <select value={udhaarForm.udhaar_type} onChange={e => setUdhaarForm({ ...udhaarForm, udhaar_type: e.target.value })} className="form-control">
                  <option value="GIVEN">Udhaar Diya (Kis ko diya)</option>
                  <option value="TAKEN">Udhaar Liya (Kis se liya)</option>
                </select>
              </div>
              <div className="form-group">
                <label>Kis Se / Kis Ko (Name)</label>
                <input type="text" required value={udhaarForm.person_name} onChange={e => setUdhaarForm({ ...udhaarForm, person_name: e.target.value })} placeholder="e.g. Ali / Supplier" className="form-control" />
              </div>
              <div className="form-group">
                <label>Kitna (Amount Rs.)</label>
                <input type="number" required value={udhaarForm.total_amount} onChange={e => setUdhaarForm({ ...udhaarForm, total_amount: e.target.value })} className="form-control" />
              </div>
              <div className="form-group">
                <label>Kab Liya / Diya (Date)</label>
                <input type="date" required value={udhaarForm.date} onChange={e => setUdhaarForm({ ...udhaarForm, date: e.target.value })} className="form-control" />
              </div>
              <div className="form-group">
                <label>Wapsi Ki Date (Due Date)</label>
                <input type="date" value={udhaarForm.due_date} onChange={e => setUdhaarForm({ ...udhaarForm, due_date: e.target.value })} className="form-control" />
              </div>
              <div className="form-group">
                <label>Kidhar / Kis Account Se</label>
                <select value={udhaarForm.account_id} onChange={e => setUdhaarForm({ ...udhaarForm, account_id: e.target.value })} className="form-control">
                  {accounts.map(acc => <option key={acc.id} value={acc.id}>{acc.name}</option>)}
                </select>
              </div>
            </div>
            <div style={{ display: 'flex', flexDirection: isMobile ? 'column' : 'row', justifyContent: 'space-between', alignItems: isMobile ? 'stretch' : 'center', gap: '10px', marginTop: '8px' }}>
              <input type="text" value={udhaarForm.notes} onChange={e => setUdhaarForm({ ...udhaarForm, notes: e.target.value })} placeholder="Notes / Reason (optional)" className="form-control" style={{ maxWidth: isMobile ? '100%' : '320px' }} />
              <label style={{ display: 'flex', alignItems: 'center', gap: '6px', fontSize: '12px', color: '#d1d5db' }}>
                <input type="checkbox" checked={udhaarForm.affect_account} onChange={e => setUdhaarForm({ ...udhaarForm, affect_account: e.target.checked })} />
                Account balance auto-update karein
              </label>
              <button type="submit" disabled={isSavingUdhaar} className="btn-primary" style={{ background: '#34d399', color: '#030712' }}>
                {isSavingUdhaar ? 'Saving...' : 'Save Udhaar'}
              </button>
            </div>
          </form>

          <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap', marginBottom: '12px' }}>
            {[
              { id: 'ALL', label: 'All' },
              { id: 'PENDING', label: 'Pending / Partial' },
              { id: 'GIVEN', label: 'Udhaar Diya' },
              { id: 'TAKEN', label: 'Udhaar Liya' }
            ].map(f => (
              <button
                key={f.id}
                type="button"
                onClick={() => setUdhaarFilter(f.id)}
                className="tab-btn"
                style={{ background: udhaarFilter === f.id ? '#38bdf8' : '#1f2937', color: udhaarFilter === f.id ? '#030712' : '#f3f4f6', fontSize: '12px' }}
              >
                {f.label}
              </button>
            ))}
          </div>

          {displayedUdhaar.length === 0 ? (
            <div className="card" style={{ textAlign: 'center', padding: '24px', color: '#9ca3af', fontSize: '13px' }}>
              Koi udhaar record maujood nahi hai.
            </div>
          ) : (
            displayedUdhaar.map(rec => {
              const total = Number(rec.total_amount) || 0;
              const paid = Number(rec.paid_amount) || 0;
              const rem = Math.max(0, total - paid);
              const isGiven = rec.udhaar_type === 'GIVEN';
              return (
                <div key={rec.id} className="transaction-item" style={{ flexDirection: isMobile ? 'column' : 'row', justifyContent: 'space-between', alignItems: isMobile ? 'stretch' : 'center', gap: '10px' }}>
                  <div style={{ minWidth: 0 }}>
                    <div style={{ display: 'flex', alignItems: 'center', flexWrap: 'wrap', gap: '8px', marginBottom: '4px' }}>
                      <h4 style={{ margin: 0, color: '#f3f4f6' }}>{rec.person_name}</h4>
                      <span className="badge" style={{ marginLeft: 0, background: isGiven ? 'rgba(52,211,153,0.15)' : 'rgba(248,113,113,0.15)', color: isGiven ? '#34d399' : '#f87171' }}>
                        {isGiven ? 'Udhaar Diya' : 'Udhaar Liya'}
                      </span>
                      <span className="badge" style={{ marginLeft: 0, background: rem === 0 ? 'rgba(52,211,153,0.2)' : 'rgba(245,158,11,0.2)', color: rem === 0 ? '#34d399' : '#fbbf24' }}>
                        {rem === 0 ? 'Settled' : `Baqi: Rs. ${rem.toLocaleString()}`}
                      </span>
                    </div>
                    <p style={{ margin: 0, fontSize: '12px', color: '#9ca3af' }}>
                      Kab: <strong>{rec.date}</strong> {rec.due_date ? `• Wapsi: ${rec.due_date}` : ''} {rec.notes ? `• ${rec.notes}` : ''}
                    </p>
                  </div>
                  <div style={{ display: 'flex', alignItems: 'center', justifyContent: isMobile ? 'space-between' : 'flex-end', flexWrap: 'wrap', gap: '8px' }}>
                    <span style={{ fontWeight: 'bold', color: '#38bdf8' }}>
                      Rs. {total.toLocaleString()} <span style={{ fontSize: '11px', color: '#9ca3af' }}>(Paid: {paid.toLocaleString()})</span>
                    </span>
                    {rem > 0 && (
                      <button
                        type="button"
                        onClick={() => {
                          setPaymentModalRec(rec);
                          setPaymentForm({ date: new Date().toISOString().split('T')[0], amount: String(rem), account_id: rec.account_id?.toString() || accounts[0]?.id.toString() || '1', notes: '' });
                        }}
                        style={{ background: '#34d399', color: '#030712', border: 'none', padding: '6px 10px', borderRadius: '6px', cursor: 'pointer', fontWeight: 'bold', fontSize: '12px' }}
                      >
                        💸 Wapsi / Pay
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => handleDeleteUdhaar(rec.id)}
                      style={{ background: '#f87171', color: '#030712', border: 'none', padding: '6px 10px', borderRadius: '6px', cursor: 'pointer', fontWeight: 'bold', fontSize: '12px' }}
                    >
                      🗑️
                    </button>
                  </div>
                </div>
              );
            })
          )}
        </div>
      )}

      {financeTab === 'budgets' && (
        <div>
          <div style={{ display: 'flex', flexDirection: isMobile ? 'column' : 'row', justifyContent: 'space-between', alignItems: isMobile ? 'stretch' : 'center', gap: '10px', marginBottom: '16px' }}>
            <div>
              <h3 style={{ margin: '0 0 4px 0', fontSize: '15px', color: '#34d399' }}>Monthly Category Budgets ({budgetMonth})</h3>
              <p style={{ margin: 0, fontSize: '12px', color: '#9ca3af' }}>Mahina badal kar us month ka category expense check karein.</p>
            </div>
            <div style={{ display: 'flex', flexDirection: isMobile ? 'column' : 'row', gap: '8px', alignItems: isMobile ? 'stretch' : 'center' }}>
              <input
                type="month"
                value={budgetMonth}
                onChange={e => { setBudgetMonth(e.target.value); if (setReportMonth) setReportMonth(e.target.value); }}
                className="form-control"
                style={{ width: isMobile ? '100%' : 'auto' }}
              />
              <button onClick={() => setIsBudgetModalOpen(true)} className="btn-primary" style={{ fontSize: '12px', width: isMobile ? '100%' : 'auto' }}>+ Set Budget Limit</button>
            </div>
          </div>
          <div className="summary-grid" style={{ gridTemplateColumns: isMobile ? '1fr' : 'repeat(2, minmax(0, 1fr))' }}>
            {expenseCategories.map(cat => {
              const bObj = budgets.find(b => b.category === cat && (!b.month || b.month === budgetMonth));
              const limit = bObj ? Number(bObj.budget_limit) || 0 : 0;
              const spent = transactions
                .filter(t => t.category === cat && t.type === 'EXPENSE' && t.date && t.date.startsWith(budgetMonth))
                .reduce((sum, t) => sum + Number(t.amount), 0);
              const pct = limit > 0 ? Math.min(100, Math.round((spent / limit) * 100)) : 0;

              return (
                <div key={cat} className="card" style={{ textAlign: 'left' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '6px', marginBottom: '8px' }}>
                    <h4 style={{ margin: 0, color: '#f3f4f6' }}>{cat}</h4>
                    <span style={{ fontSize: '12px', color: '#38bdf8' }}>Limit: Rs. {limit.toLocaleString()}</span>
                  </div>
                  <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '12px', color: '#9ca3af', marginBottom: '6px' }}>
                    <span>Spent ({budgetMonth}): Rs. {spent.toLocaleString()}</span>
                    <span style={{ color: spent > limit && limit > 0 ? '#f87171' : '#34d399' }}>{pct}%</span>
                  </div>
                  <div style={{ width: '100%', background: '#1f2937', height: '8px', borderRadius: '4px', overflow: 'hidden' }}>
                    <div style={{ width: `${pct}%`, background: spent > limit && limit > 0 ? '#f87171' : '#34d399', height: '100%' }}></div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {financeTab === 'report' && (
        <div className="card" style={{ textAlign: 'left' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: isMobile ? 'stretch' : 'center', marginBottom: '16px', flexWrap: 'wrap', gap: '10px' }}>
            <div>
              <h3 style={{ margin: '0 0 4px 0', color: '#38bdf8' }}>Monthly Summary & Visual Comparison</h3>
              <p style={{ margin: 0, fontSize: '12px', color: '#9ca3af' }}>Select month to review income vs expense and export CSV.</p>
            </div>
            <div style={{ display: 'flex', flexDirection: isMobile ? 'column' : 'row', gap: '10px', alignItems: isMobile ? 'stretch' : 'center', width: isMobile ? '100%' : 'auto' }}>
              <input type="month" value={reportMonth} onChange={e => setReportMonth(e.target.value)} className="form-control" style={{ width: isMobile ? '100%' : 'auto' }} />
              <button onClick={exportToCSV} className="btn-primary" style={{ background: '#34d399', color: '#030712', fontSize: '12px', padding: '10px 14px', width: isMobile ? '100%' : 'auto' }}>📥 Download Excel (CSV)</button>
            </div>
          </div>

          <div style={{ background: '#030712', padding: '12px', borderRadius: '8px', border: '1px solid #1f2937', marginBottom: '16px' }}>
            <div style={{ marginBottom: '10px' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '12px', marginBottom: '4px' }}>
                <span style={{ color: '#34d399' }}>Income ({reportMonth})</span>
                <strong>Rs. {currentMonthIncome.toLocaleString()}</strong>
              </div>
              <div style={{ width: '100%', background: '#1f2937', height: '10px', borderRadius: '5px', overflow: 'hidden' }}>
                <div style={{ width: `${Math.round((currentMonthIncome / barMax) * 100)}%`, background: '#34d399', height: '100%' }} />
              </div>
            </div>
            <div>
              <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '12px', marginBottom: '4px' }}>
                <span style={{ color: '#f87171' }}>Expense ({reportMonth})</span>
                <strong>Rs. {currentMonthExpense.toLocaleString()}</strong>
              </div>
              <div style={{ width: '100%', background: '#1f2937', height: '10px', borderRadius: '5px', overflow: 'hidden' }}>
                <div style={{ width: `${Math.round((currentMonthExpense / barMax) * 100)}%`, background: '#f87171', height: '100%' }} />
              </div>
            </div>
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: isMobile ? '1fr' : 'repeat(3, minmax(0, 1fr))', gap: '10px', marginBottom: '18px', background: '#030712', padding: '12px', borderRadius: '8px', border: '1px solid #1f2937' }}>
            <div>
              <span style={{ fontSize: '11px', color: '#9ca3af', display: 'block' }}>Expense ({reportMonth})</span>
              <strong style={{ color: '#f87171', fontSize: '14px' }}>Rs. {currentMonthExpense.toLocaleString()}</strong>
            </div>
            <div>
              <span style={{ fontSize: '11px', color: '#9ca3af', display: 'block' }}>Previous Month ({prevMonthStr || '-'})</span>
              <strong style={{ color: '#9ca3af', fontSize: '14px' }}>Rs. {prevMonthExpense.toLocaleString()}</strong>
            </div>
            <div>
              <span style={{ fontSize: '11px', color: '#9ca3af', display: 'block' }}>Month-over-Month Change</span>
              <strong style={{ color: momDiff > 0 ? '#f87171' : '#34d399', fontSize: '14px' }}>
                {momDiff >= 0 ? '+' : ''}Rs. {momDiff.toLocaleString()}
                {momPct !== null ? ` (${momPct >= 0 ? '+' : ''}${momPct}%)` : ''}
              </strong>
            </div>
          </div>

          <div style={{ width: '100%', overflowX: 'auto', WebkitOverflowScrolling: 'touch' }}>
            <table style={{ width: '100%', minWidth: '520px', borderCollapse: 'collapse', textAlign: 'left', fontSize: '13px' }}>
              <thead>
                <tr style={{ background: '#030712', color: '#9ca3af', borderBottom: '1px solid #1f2937' }}>
                  <th style={{ padding: '12px' }}>Category</th>
                  <th style={{ padding: '12px' }}>Total Expense ({reportMonth})</th>
                  <th style={{ padding: '12px' }}>Monthly Budget</th>
                  <th style={{ padding: '12px' }}>Status</th>
                </tr>
              </thead>
              <tbody>
                {expenseCategories.map(cat => {
                  const spent = transactions.filter(t => t.category === cat && t.type === 'EXPENSE' && t.date.startsWith(reportMonth)).reduce((s, t) => s + Number(t.amount), 0);
                  const bObj = budgets.find(b => b.category === cat && (!b.month || b.month === reportMonth));
                  const limit = bObj ? Number(bObj.budget_limit) || 0 : 0;
                  if (spent === 0 && limit === 0) return null;
                  return (
                    <tr key={cat} style={{ borderBottom: '1px solid #1f2937' }}>
                      <td style={{ padding: '12px', fontWeight: 'bold', color: '#f3f4f6' }}>{cat}</td>
                      <td style={{ padding: '12px', color: '#f87171', whiteSpace: 'nowrap' }}>Rs. {spent.toLocaleString()}</td>
                      <td style={{ padding: '12px', color: '#38bdf8', whiteSpace: 'nowrap' }}>Rs. {limit.toLocaleString()}</td>
                      <td style={{ padding: '12px', whiteSpace: 'nowrap' }}>
                        {limit > 0 ? (
                          <span style={{ color: spent > limit ? '#f87171' : '#34d399', fontWeight: 'bold' }}>{spent > limit ? 'Over Budget ⚠️' : 'Within Budget ✅'}</span>
                        ) : <span style={{ color: '#9ca3af' }}>No limit set</span>}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {financeTab === 'accounts' && (
        <div className="summary-grid" style={{ gridTemplateColumns: isMobile ? '1fr' : 'repeat(3, minmax(0, 1fr))' }}>
          {accounts.map(acc => (
            <div key={acc.id} className="card" onClick={() => { setSelectedAccount(acc); setIsAccountModalOpen(true); }} style={{ cursor: 'pointer', textAlign: 'left', borderLeft: '4px solid #38bdf8' }}>
              <span className="label">{acc.name}</span>
              <span className="value" style={{ fontSize: '20px', color: '#f3f4f6', marginTop: '6px', display: 'block' }}>Rs. {(Number(acc.balance) || 0).toLocaleString()}</span>
              <span style={{ fontSize: '11px', color: '#34d399', marginTop: '8px', display: 'block' }}>View Ledger →</span>
            </div>
          ))}
        </div>
      )}

      {paymentModalRec && (
        <div className="modal-overlay" style={{ zIndex: 1450 }}>
          <div className="modal-content" style={{ maxWidth: '420px', textAlign: 'left' }}>
            <h3 style={{ marginTop: 0, color: '#34d399' }}>Udhaar Wapsi / Payment — {paymentModalRec.person_name}</h3>
            <form onSubmit={handleAddPayment}>
              <div className="form-group">
                <label>Date</label>
                <input type="date" required value={paymentForm.date} onChange={e => setPaymentForm({ ...paymentForm, date: e.target.value })} className="form-control" />
              </div>
              <div className="form-group">
                <label>Amount (Rs.)</label>
                <input type="number" required value={paymentForm.amount} onChange={e => setPaymentForm({ ...paymentForm, amount: e.target.value })} className="form-control" />
              </div>
              <div className="form-group">
                <label>Account / Wallet</label>
                <select value={paymentForm.account_id} onChange={e => setPaymentForm({ ...paymentForm, account_id: e.target.value })} className="form-control">
                  {accounts.map(acc => <option key={acc.id} value={acc.id}>{acc.name}</option>)}
                </select>
              </div>
              <div className="form-group">
                <label>Notes</label>
                <input type="text" value={paymentForm.notes} onChange={e => setPaymentForm({ ...paymentForm, notes: e.target.value })} className="form-control" />
              </div>
              <div style={{ display: 'flex', gap: '10px', marginTop: '14px' }}>
                <button type="button" onClick={() => setPaymentModalRec(null)} className="btn-primary" style={{ background: '#374151', flex: 1 }}>Cancel</button>
                <button type="submit" disabled={isSavingUdhaar} className="btn-primary" style={{ background: '#34d399', color: '#030712', flex: 1 }}>
                  {isSavingUdhaar ? 'Saving...' : 'Save Payment'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
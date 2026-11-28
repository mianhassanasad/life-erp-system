import { useState, useEffect } from 'react';

export default function TransactionModal({
  isOpen,
  onClose,
  editingTransaction,
  formData,
  setFormData,
  accounts,
  expenseCategories,
  incomeCategories,
  onSubmit,
  isSubmitting = false
}) {
  const [isMobile, setIsMobile] = useState(
    typeof window !== 'undefined' ? window.innerWidth <= 640 : false
  );

  useEffect(() => {
    const handleResize = () => setIsMobile(window.innerWidth <= 640);
    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, []);

  if (!isOpen) return null;

  const activeCategories = formData.type === 'EXPENSE' ? expenseCategories : incomeCategories;

  const handleTypeChange = (nextType) => {
    const nextList = nextType === 'EXPENSE' ? expenseCategories : incomeCategories;
    const nextCategory = nextList.includes(formData.category)
      ? formData.category
      : (nextList[0] || 'Others');
    setFormData({
      ...formData,
      type: nextType,
      category: nextCategory
    });
  };

  return (
    <div className="modal-overlay">
      <div className="modal-content">
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '8px', marginBottom: '14px', borderBottom: '1px solid #1f2937', paddingBottom: '10px' }}>
          <h3 style={{ margin: 0 }}>{editingTransaction ? 'Edit Transaction' : 'New Transaction'}</h3>
          <button
            type="button"
            onClick={onClose}
            style={{ background: 'none', border: 'none', color: '#9ca3af', cursor: 'pointer', fontSize: '18px', padding: '4px 8px' }}
          >
            ✕
          </button>
        </div>
        <form onSubmit={onSubmit}>
          <div className="grid-2" style={{ gridTemplateColumns: isMobile ? '1fr' : 'repeat(2, minmax(0, 1fr))' }}>
            <div className="form-group">
              <label>Type</label>
              <select
                value={formData.type}
                onChange={e => handleTypeChange(e.target.value)}
                className="form-control"
              >
                <option value="EXPENSE">Expense (-)</option>
                <option value="INCOME">Income (+)</option>
              </select>
            </div>
            <div className="form-group">
              <label>Date</label>
              <input
                type="date"
                required
                value={formData.date}
                onChange={e => setFormData({ ...formData, date: e.target.value })}
                className="form-control"
              />
            </div>
          </div>
          <div className="grid-2" style={{ gridTemplateColumns: isMobile ? '1fr' : 'repeat(2, minmax(0, 1fr))' }}>
            <div className="form-group">
              <label>Category</label>
              <select
                value={formData.category}
                onChange={e => setFormData({ ...formData, category: e.target.value })}
                className="form-control"
              >
                {activeCategories.map(c => <option key={c} value={c}>{c}</option>)}
              </select>
            </div>
            <div className="form-group">
              <label>Account</label>
              <select
                value={formData.account_id}
                onChange={e => setFormData({ ...formData, account_id: e.target.value })}
                className="form-control"
              >
                {accounts.map(acc => <option key={acc.id} value={acc.id}>{acc.name}</option>)}
              </select>
            </div>
          </div>
          <div className="form-group">
            <label>Amount (Rs.)</label>
            <input
              type="number"
              required
              min="0.01"
              step="any"
              placeholder="0"
              value={formData.amount}
              onChange={e => setFormData({ ...formData, amount: e.target.value })}
              className="form-control"
            />
          </div>
          <div className="form-group">
            <label>Description</label>
            <input
              type="text"
              placeholder="e.g. Grocery, Electricity bill, Client payment"
              value={formData.description}
              onChange={e => setFormData({ ...formData, description: e.target.value })}
              className="form-control"
            />
          </div>
          <div style={{ display: 'flex', flexDirection: isMobile ? 'column' : 'row', gap: '10px', marginTop: '16px' }}>
            <button
              type="button"
              onClick={onClose}
              disabled={isSubmitting}
              className="btn-primary"
              style={{ background: '#374151', flex: 1 }}
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={isSubmitting}
              className="btn-primary"
              style={{ flex: 1 }}
            >
              {isSubmitting ? 'Saving...' : (editingTransaction ? 'Update' : 'Save')}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
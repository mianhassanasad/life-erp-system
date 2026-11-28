import { useState, useEffect } from 'react';

export default function BudgetModal({
  isOpen,
  onClose,
  budgetForm,
  setBudgetForm,
  expenseCategories,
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

  const selectedMonth = budgetForm.month || new Date().toISOString().slice(0, 7);

  return (
    <div className="modal-overlay">
      <div className="modal-content" style={{ maxWidth: '400px' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '8px', marginBottom: '16px', borderBottom: '1px solid #1f2937', paddingBottom: '12px' }}>
          <h3 style={{ margin: 0, fontSize: '16px', color: '#f59e0b', overflowWrap: 'anywhere' }}>
            Set Category Monthly Budget
          </h3>
          <button
            type="button"
            onClick={onClose}
            style={{ background: 'none', border: 'none', color: '#9ca3af', cursor: 'pointer', fontSize: '18px', padding: '4px 8px', flexShrink: 0 }}
          >
            ✕
          </button>
        </div>
        <form onSubmit={onSubmit}>
          <div className="form-group">
            <label>Month</label>
            <input
              type="month"
              required
              value={selectedMonth}
              onChange={e => setBudgetForm({ ...budgetForm, month: e.target.value })}
              className="form-control"
            />
          </div>
          <div className="form-group">
            <label>Category</label>
            <select
              value={budgetForm.category}
              onChange={e => setBudgetForm({ ...budgetForm, category: e.target.value })}
              className="form-control"
            >
              {expenseCategories.map(c => <option key={c} value={c}>{c}</option>)}
            </select>
          </div>
          <div className="form-group">
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '8px', marginBottom: '6px' }}>
              <label style={{ margin: 0 }}>Monthly Budget Limit (Rs.)</label>
              <button
                type="button"
                onClick={() => setBudgetForm({ ...budgetForm, budget_limit: '0' })}
                style={{ background: 'none', border: 'none', color: '#9ca3af', cursor: 'pointer', fontSize: '11px', padding: 0 }}
              >
                Set 0
              </button>
            </div>
            <input
              type="number"
              required
              min="0"
              step="any"
              placeholder="0"
              value={budgetForm.budget_limit}
              onChange={e => setBudgetForm({ ...budgetForm, budget_limit: e.target.value })}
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
              style={{ flex: 1, background: '#f59e0b', color: '#030712' }}
            >
              {isSubmitting ? 'Saving...' : 'Save Budget'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
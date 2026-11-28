import { useState, useEffect } from 'react';

export default function SharedModal({
  isOpen,
  onClose,
  sharedForm,
  setSharedForm,
  currentSubCat,
  filteredItems,
  accounts,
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

  const selectedCount = sharedForm.selected_codes?.length || 0;
  const totalNum = Number(sharedForm.total_amount) || 0;
  const perItemShare = selectedCount > 0 && totalNum > 0 ? totalNum / selectedCount : 0;

  const handleToggleAll = () => {
    if (selectedCount === filteredItems.length) {
      setSharedForm({ ...sharedForm, selected_codes: [] });
    } else {
      setSharedForm({ ...sharedForm, selected_codes: filteredItems.map(i => i.code) });
    }
  };

  return (
    <div className="modal-overlay">
      <div className="modal-content" style={{ maxWidth: '520px' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '8px', marginBottom: '16px', borderBottom: '1px solid #1f2937', paddingBottom: '12px' }}>
          <h3 style={{ margin: 0, fontSize: '16px', color: '#f59e0b', overflowWrap: 'anywhere' }}>
            Shared Expense ({currentSubCat})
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
          <div className="grid-2" style={{ gridTemplateColumns: isMobile ? '1fr' : 'repeat(2, minmax(0, 1fr))' }}>
            <div className="form-group">
              <label>Expense Category</label>
              <select
                value={sharedForm.expense_type}
                onChange={e => setSharedForm({ ...sharedForm, expense_type: e.target.value })}
                className="form-control"
              >
                <option value="Medicine">Medicine 💊</option>
                <option value="Seed / Feed">Seed / Feed 🌾</option>
                <option value="Cages / Boxes">Cages / Boxes 📦</option>
              </select>
            </div>
            <div className="form-group">
              <label>Total Amount (Rs.)</label>
              <input
                type="number"
                required
                min="0.01"
                step="any"
                placeholder="0"
                value={sharedForm.total_amount}
                onChange={e => setSharedForm({ ...sharedForm, total_amount: e.target.value })}
                className="form-control"
              />
            </div>
          </div>
          <div className="form-group">
            <label>Description / Title</label>
            <input
              type="text"
              required
              placeholder="e.g. Multivitamin or Seed bag"
              value={sharedForm.title}
              onChange={e => setSharedForm({ ...sharedForm, title: e.target.value })}
              className="form-control"
            />
          </div>

          <div className="form-group">
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '8px', marginBottom: '6px' }}>
              <label style={{ margin: 0 }}>Select Birds / Items ({selectedCount} selected)</label>
              {filteredItems.length > 0 && (
                <button
                  type="button"
                  onClick={handleToggleAll}
                  style={{ background: 'none', border: 'none', color: '#38bdf8', cursor: 'pointer', fontSize: '12px', fontWeight: 'bold', padding: 0 }}
                >
                  {selectedCount === filteredItems.length ? 'Clear All' : 'Select All'}
                </button>
              )}
            </div>
            <div style={{ maxHeight: '140px', overflowY: 'auto', WebkitOverflowScrolling: 'touch', background: '#030712', padding: '8px', borderRadius: '8px', border: '1px solid #1f2937' }}>
              {filteredItems.length === 0 ? (
                <div style={{ color: '#9ca3af', fontSize: '12px', padding: '6px 4px' }}>
                  Is category mein koi stock item nahi mila.
                </div>
              ) : (
                filteredItems.map(item => (
                  <label key={item.code} style={{ display: 'flex', alignItems: 'center', gap: '8px', fontSize: '14px', padding: '6px 4px', cursor: 'pointer', color: '#f3f4f6' }}>
                    <input
                      type="checkbox"
                      checked={sharedForm.selected_codes.includes(item.code)}
                      onChange={e => {
                        const checked = e.target.checked;
                        const current = [...sharedForm.selected_codes];
                        if (checked) current.push(item.code);
                        else { const idx = current.indexOf(item.code); if (idx > -1) current.splice(idx, 1); }
                        setSharedForm({ ...sharedForm, selected_codes: current });
                      }}
                    />
                    <span style={{ overflowWrap: 'anywhere' }}>{item.code}</span>
                  </label>
                ))
              )}
            </div>
            {selectedCount > 0 && (
              <div style={{ fontSize: '12px', color: '#f59e0b', marginTop: '6px' }}>
                Per-item share: <strong>Rs. {Math.round(perItemShare).toLocaleString()}</strong> ({selectedCount} items)
              </div>
            )}
          </div>

          <div className="grid-2" style={{ gridTemplateColumns: isMobile ? '1fr' : 'repeat(2, minmax(0, 1fr))', marginTop: '10px' }}>
            <div className="form-group">
              <label>Date</label>
              <input
                type="date"
                required
                value={sharedForm.date}
                onChange={e => setSharedForm({ ...sharedForm, date: e.target.value })}
                className="form-control"
              />
            </div>
            <div className="form-group">
              <label>Account</label>
              <select
                value={sharedForm.account_id}
                onChange={e => setSharedForm({ ...sharedForm, account_id: e.target.value })}
                className="form-control"
              >
                {accounts.map(acc => <option key={acc.id} value={acc.id}>{acc.name}</option>)}
              </select>
            </div>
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
              {isSubmitting ? 'Saving...' : 'Divide Expense'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
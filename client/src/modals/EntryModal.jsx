import { useState, useEffect } from 'react';

export default function EntryModal({
  isOpen,
  onClose,
  editingEntry,
  entryForm,
  setEntryForm,
  currentSubCat,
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

  return (
    <div className="modal-overlay">
      <div className="modal-content" style={{ maxWidth: '500px' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '8px', marginBottom: '16px', borderBottom: '1px solid #1f2937', paddingBottom: '12px' }}>
          <h3 style={{ margin: 0, fontSize: '16px', color: '#34d399', overflowWrap: 'anywhere' }}>
            {editingEntry ? 'Edit Entry' : 'Add Stock Entry'} ({currentSubCat})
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
              <label>Entry Type</label>
              <select
                value={entryForm.entry_type}
                onChange={e => setEntryForm({ ...entryForm, entry_type: e.target.value })}
                className="form-control"
              >
                <option value="PURCHASE">PURCHASE (Expense)</option>
                <option value="SALE">SALE (Income)</option>
                <option value="DEATH">DEATH (Mortality)</option>
              </select>
            </div>
            <div className="form-group">
              <label>Item Code / Ring No</label>
              <input
                type="text"
                required
                placeholder="e.g. PERF-01 / RING-12"
                value={entryForm.code}
                onChange={e => setEntryForm({ ...entryForm, code: e.target.value.toUpperCase() })}
                className="form-control"
              />
            </div>
          </div>
          <div className="grid-2" style={{ gridTemplateColumns: isMobile ? '1fr' : 'repeat(2, minmax(0, 1fr))' }}>
            <div className="form-group">
              <label>Quantity</label>
              <input
                type="number"
                required
                min="1"
                step="1"
                value={entryForm.qty}
                onChange={e => setEntryForm({ ...entryForm, qty: e.target.value })}
                className="form-control"
              />
            </div>
            <div className="form-group">
              <label>Total Amount (Rs.)</label>
              <input
                type="number"
                min="0"
                step="any"
                placeholder="0"
                value={entryForm.amount}
                onChange={e => setEntryForm({ ...entryForm, amount: e.target.value })}
                className="form-control"
              />
            </div>
          </div>
          <div className="grid-2" style={{ gridTemplateColumns: isMobile ? '1fr' : 'repeat(2, minmax(0, 1fr))' }}>
            <div className="form-group">
              <label>Date</label>
              <input
                type="date"
                required
                value={entryForm.date}
                onChange={e => setEntryForm({ ...entryForm, date: e.target.value })}
                className="form-control"
              />
            </div>
            <div className="form-group">
              <label>Sync Account</label>
              <select
                value={entryForm.account_id}
                onChange={e => setEntryForm({ ...entryForm, account_id: e.target.value })}
                className="form-control"
              >
                {accounts.map(acc => (
                  <option key={acc.id} value={acc.id}>
                    {acc.name} (Rs. {Number(acc.balance || 0).toLocaleString()})
                  </option>
                ))}
              </select>
            </div>
          </div>
          <div className="form-group">
            <label>Notes (Optional)</label>
            <input
              type="text"
              placeholder="Optional note or batch detail"
              value={entryForm.notes || ''}
              onChange={e => setEntryForm({ ...entryForm, notes: e.target.value })}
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
              style={{ flex: 1, background: '#34d399', color: '#030712' }}
            >
              {isSubmitting ? 'Saving...' : 'Save Entry'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
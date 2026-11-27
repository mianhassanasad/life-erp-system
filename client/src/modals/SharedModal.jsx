import { useState, useEffect } from 'react';

export default function SharedModal({ isOpen, onClose, sharedForm, setSharedForm, currentSubCat, filteredItems, accounts, onSubmit }) {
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
      <div className="modal-content" style={{ maxWidth: '520px' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '8px', marginBottom: '16px', borderBottom: '1px solid #1f2937', paddingBottom: '12px' }}>
          <h3 style={{ margin: 0, fontSize: '16px', color: '#f59e0b', overflowWrap: 'anywhere' }}>Shared Expense ({currentSubCat})</h3>
          <button onClick={onClose} style={{ background: 'none', border: 'none', color: '#9ca3af', cursor: 'pointer', fontSize: '18px', padding: '4px 8px', flexShrink: 0 }}>✕</button>
        </div>
        <form onSubmit={onSubmit}>
          <div className="grid-2" style={{ gridTemplateColumns: isMobile ? '1fr' : 'repeat(2, minmax(0, 1fr))' }}>
            <div className="form-group">
              <label>Expense Category</label>
              <select value={sharedForm.expense_type} onChange={e => setSharedForm({ ...sharedForm, expense_type: e.target.value })} className="form-control">
                <option value="Medicine">Medicine 💊</option>
                <option value="Seed / Feed">Seed / Feed 🌾</option>
                <option value="Cages / Boxes">Cages / Boxes 📦</option>
              </select>
            </div>
            <div className="form-group">
              <label>Total Amount (Rs.)</label>
              <input type="number" required value={sharedForm.total_amount} onChange={e => setSharedForm({ ...sharedForm, total_amount: e.target.value })} className="form-control" />
            </div>
          </div>
          <div className="form-group">
            <label>Description / Title</label>
            <input type="text" required placeholder="Title..." value={sharedForm.title} onChange={e => setSharedForm({ ...sharedForm, title: e.target.value })} className="form-control" />
          </div>
          
          <div className="form-group">
            <label>Select Birds / Items</label>
            <div style={{ maxHeight: '140px', overflowY: 'auto', WebkitOverflowScrolling: 'touch', background: '#030712', padding: '8px', borderRadius: '8px', border: '1px solid #1f2937' }}>
              {filteredItems.map(item => (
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
              ))}
            </div>
          </div>

          <div className="grid-2" style={{ gridTemplateColumns: isMobile ? '1fr' : 'repeat(2, minmax(0, 1fr))', marginTop: '10px' }}>
            <div className="form-group">
              <label>Date</label>
              <input type="date" required value={sharedForm.date} onChange={e => setSharedForm({ ...sharedForm, date: e.target.value })} className="form-control" />
            </div>
            <div className="form-group">
              <label>Account</label>
              <select value={sharedForm.account_id} onChange={e => setSharedForm({ ...sharedForm, account_id: e.target.value })} className="form-control">
                {accounts.map(acc => <option key={acc.id} value={acc.id}>{acc.name}</option>)}
              </select>
            </div>
          </div>
          <div style={{ display: 'flex', flexDirection: isMobile ? 'column' : 'row', gap: '10px', marginTop: '16px' }}>
            <button type="button" onClick={onClose} className="btn-primary" style={{ background: '#374151', flex: 1 }}>Cancel</button>
            <button type="submit" className="btn-primary" style={{ flex: 1, background: '#f59e0b', color: '#030712' }}>Divide Expense</button>
          </div>
        </form>
      </div>
    </div>
  );
}
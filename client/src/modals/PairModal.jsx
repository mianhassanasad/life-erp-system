import { useState, useEffect } from 'react';

export default function PairModal({ isOpen, onClose, pairForm, setPairForm, birdStockItems, onSubmit }) {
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
      <div className="modal-content" style={{ maxWidth: '450px' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '8px', marginBottom: '16px', borderBottom: '1px solid #1f2937', paddingBottom: '12px' }}>
          <h3 style={{ margin: 0, fontSize: '16px', color: '#facc15', overflowWrap: 'anywhere' }}>Add Bird Breeding Pair</h3>
          <button onClick={onClose} style={{ background: 'none', border: 'none', color: '#9ca3af', cursor: 'pointer', fontSize: '18px', padding: '4px 8px', flexShrink: 0 }}>✕</button>
        </div>
        <form onSubmit={onSubmit}>
          <div className="grid-2" style={{ gridTemplateColumns: isMobile ? '1fr' : 'repeat(2, minmax(0, 1fr))' }}>
            <div className="form-group">
              <label>Cage No</label>
              <input type="text" required value={pairForm.cage_no} onChange={e => setPairForm({ ...pairForm, cage_no: e.target.value })} className="form-control" />
            </div>
            <div className="form-group">
              <label>Mutation / Category</label>
              <input type="text" required value={pairForm.mutation} onChange={e => setPairForm({ ...pairForm, mutation: e.target.value })} className="form-control" />
            </div>
          </div>
          <div className="grid-2" style={{ gridTemplateColumns: isMobile ? '1fr' : 'repeat(2, minmax(0, 1fr))' }}>
            <div className="form-group">
              <label>Male Bird Code</label>
              <select value={pairForm.male_code} onChange={e => setPairForm({ ...pairForm, male_code: e.target.value })} className="form-control" required>
                <option value="">Select Male Code</option>
                {birdStockItems.map(i => <option key={i.code} value={i.code}>{i.code}</option>)}
              </select>
            </div>
            <div className="form-group">
              <label>Female Bird Code</label>
              <select value={pairForm.female_code} onChange={e => setPairForm({ ...pairForm, female_code: e.target.value })} className="form-control" required>
                <option value="">Select Female Code</option>
                {birdStockItems.map(i => <option key={i.code} value={i.code}>{i.code}</option>)}
              </select>
            </div>
          </div>
          <div className="form-group">
            <label>Pairing Start Date</label>
            <input type="date" required value={pairForm.start_date} onChange={e => setPairForm({ ...pairForm, start_date: e.target.value })} className="form-control" />
          </div>
          <div style={{ display: 'flex', flexDirection: isMobile ? 'column' : 'row', gap: '10px', marginTop: '16px' }}>
            <button type="button" onClick={onClose} className="btn-primary" style={{ background: '#374151', flex: 1 }}>Cancel</button>
            <button type="submit" className="btn-primary" style={{ flex: 1, background: '#facc15', color: '#030712' }}>Save Pair</button>
          </div>
        </form>
      </div>
    </div>
  );
}
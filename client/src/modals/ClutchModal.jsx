import { useState, useEffect } from 'react';

export default function ClutchModal({
  isOpen,
  onClose,
  clutchForm,
  setClutchForm,
  selectedPairForClutch,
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

  if (!isOpen || !selectedPairForClutch) return null;

  const totalEggsNum = Number(clutchForm.total_eggs) || 0;
  const fertileNum = Number(clutchForm.fertile_eggs) || 0;
  const disNum = Number(clutchForm.dead_in_shell) || 0;
  const hatchedNum = Number(clutchForm.babies_hatched) || 0;

  const exceedsTotal =
    totalEggsNum > 0 &&
    (fertileNum > totalEggsNum || disNum + hatchedNum > totalEggsNum);

  return (
    <div className="modal-overlay">
      <div className="modal-content" style={{ maxWidth: '450px' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '8px', marginBottom: '16px', borderBottom: '1px solid #1f2937', paddingBottom: '12px' }}>
          <h3 style={{ margin: 0, fontSize: '16px', color: '#34d399', overflowWrap: 'anywhere' }}>
            Add Clutch / Eggs (Cage #{selectedPairForClutch.cage_no})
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
            <label>Lay Date</label>
            <input
              type="date"
              required
              value={clutchForm.lay_date}
              onChange={e => setClutchForm({ ...clutchForm, lay_date: e.target.value })}
              className="form-control"
            />
          </div>
          <div className="grid-2" style={{ gridTemplateColumns: isMobile ? '1fr' : 'repeat(2, minmax(0, 1fr))' }}>
            <div className="form-group">
              <label>Total Eggs</label>
              <input
                type="number"
                required
                min="0"
                step="1"
                value={clutchForm.total_eggs}
                onChange={e => setClutchForm({ ...clutchForm, total_eggs: e.target.value })}
                className="form-control"
              />
            </div>
            <div className="form-group">
              <label>Fertile Eggs</label>
              <input
                type="number"
                required
                min="0"
                step="1"
                value={clutchForm.fertile_eggs}
                onChange={e => setClutchForm({ ...clutchForm, fertile_eggs: e.target.value })}
                className="form-control"
              />
            </div>
          </div>
          <div className="grid-2" style={{ gridTemplateColumns: isMobile ? '1fr' : 'repeat(2, minmax(0, 1fr))' }}>
            <div className="form-group">
              <label>Dead in Shell (DIS)</label>
              <input
                type="number"
                required
                min="0"
                step="1"
                value={clutchForm.dead_in_shell}
                onChange={e => setClutchForm({ ...clutchForm, dead_in_shell: e.target.value })}
                className="form-control"
              />
            </div>
            <div className="form-group">
              <label>Babies Hatched</label>
              <input
                type="number"
                required
                min="0"
                step="1"
                value={clutchForm.babies_hatched}
                onChange={e => setClutchForm({ ...clutchForm, babies_hatched: e.target.value })}
                className="form-control"
              />
            </div>
          </div>
          {exceedsTotal && (
            <div style={{ color: '#facc15', fontSize: '12px', marginBottom: '10px' }}>
              ⚠️ Fertile / DIS + Hatched ki ginti Total Eggs ({totalEggsNum}) se zyada lag rahi hai.
            </div>
          )}
          <div className="form-group">
            <label>Notes (Optional)</label>
            <input
              type="text"
              placeholder="Optional clutch notes"
              value={clutchForm.notes || ''}
              onChange={e => setClutchForm({ ...clutchForm, notes: e.target.value })}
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
              {isSubmitting ? 'Saving...' : 'Save Clutch'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
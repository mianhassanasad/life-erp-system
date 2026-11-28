import { useState, useEffect } from 'react';

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000';

export default function StockModule({
  businessTab, setBusinessTab, storeCategories, storeSubCategory, setStoreSubCategory,
  birdSubTab, setBirdSubTab, bizSubView, setBizSubView, setIsSharedModalOpen,
  setIsEntryModalOpen, setEditingEntry, setEntryForm, accounts, currentSubCat,
  filteredItems, filteredEntries, birdPairs, birdClutches, birdStockItems,
  setIsPairModalOpen, setSelectedPairForClutch, setIsClutchModalOpen, setViewingItem, setIsViewModalOpen,
  handleDeleteEntry, onRequestDeletePair, onRequestDeleteClutch, fetchData
}) {
  const [isMobile, setIsMobile] = useState(
    typeof window !== 'undefined' ? window.innerWidth <= 640 : false
  );
  const [searchTerm, setSearchTerm] = useState('');
  const [entryTypeFilter, setEntryTypeFilter] = useState('ALL');
  const [inspectedEntry, setInspectedEntry] = useState(null);

  useEffect(() => {
    const handleResize = () => setIsMobile(window.innerWidth <= 640);
    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, []);

  const openNewEntryModal = () => {
    setEditingEntry(null);
    setEntryForm({
      date: new Date().toISOString().split('T')[0],
      code: '',
      entry_type: 'PURCHASE',
      qty: 1,
      amount: '',
      account_id: accounts[0]?.id.toString() || '1',
      notes: ''
    });
    setIsEntryModalOpen(true);
  };

  const normalizedQuery = searchTerm.trim().toLowerCase();

  const displayedItems = filteredItems.filter(item => {
    if (!normalizedQuery) return true;
    const code = (item.code || '').toLowerCase();
    const sub = (item.sub_category || '').toLowerCase();
    return code.includes(normalizedQuery) || sub.includes(normalizedQuery);
  });

  const displayedEntries = filteredEntries.filter(e => {
    if (entryTypeFilter !== 'ALL' && e.entry_type !== entryTypeFilter) return false;
    if (!normalizedQuery) return true;
    const code = (e.code || '').toLowerCase();
    const notes = (e.notes || '').toLowerCase();
    const type = (e.entry_type || '').toLowerCase();
    const dt = (e.date || '').toLowerCase();
    return code.includes(normalizedQuery) || notes.includes(normalizedQuery) || type.includes(normalizedQuery) || dt.includes(normalizedQuery);
  });

  return (
    <div style={{ maxWidth: '100%', overflowX: 'clip' }}>
      <div className="tabs-bar" style={{ gap: '10px', marginBottom: '15px', marginTop: 0 }}>
        <button onClick={() => setBusinessTab('Store')} className={`tab-btn ${businessTab === 'Store' ? 'active' : ''}`}>🛍️ Store</button>
        <button onClick={() => setBusinessTab('Goat Farming')} className={`tab-btn ${businessTab === 'Goat Farming' ? 'active' : ''}`}>🐐 Goat Farming</button>
        <button onClick={() => setBusinessTab('Bird Business')} className={`tab-btn ${businessTab === 'Bird Business' ? 'active' : ''}`}>🦜 Bird Business</button>
      </div>

      {businessTab === 'Store' && (
        <div className="tabs-bar" style={{ gap: '8px', marginBottom: '16px', marginTop: 0 }}>
          {storeCategories.map(cat => (
            <button
              key={cat}
              onClick={() => setStoreSubCategory(cat)}
              className="tab-btn"
              style={{
                fontSize: '12px',
                padding: '6px 12px',
                background: storeSubCategory === cat ? '#38bdf8' : '#1f2937',
                color: storeSubCategory === cat ? '#030712' : '#f3f4f6'
              }}
            >
              {cat}
            </button>
          ))}
        </div>
      )}

      {businessTab === 'Bird Business' && (
        <div
          style={{
            display: 'flex',
            flexDirection: isMobile ? 'column' : 'row',
            gap: '10px',
            marginBottom: '16px'
          }}
        >
          <button
            onClick={() => setBirdSubTab('stock')}
            className={`tab-btn ${birdSubTab === 'stock' ? 'active' : ''}`}
            style={{
              background: birdSubTab === 'stock' ? '#38bdf8' : '#1f2937',
              color: birdSubTab === 'stock' ? '#030712' : '#fff',
              width: isMobile ? '100%' : 'auto'
            }}
          >
            📦 Bird Stock & Purchase/Sale
          </button>
          <button
            onClick={() => setBirdSubTab('breeding')}
            className={`tab-btn ${birdSubTab === 'breeding' ? 'active' : ''}`}
            style={{
              background: birdSubTab === 'breeding' ? '#facc15' : '#1f2937',
              color: birdSubTab === 'breeding' ? '#030712' : '#fff',
              width: isMobile ? '100%' : 'auto'
            }}
          >
            🧬 Breeding Pairs & Eggs Record
          </button>
        </div>
      )}

      {businessTab !== 'Bird Business' || birdSubTab === 'stock' ? (
        <div>
          <div
            className="header"
            style={{
              marginBottom: '12px',
              padding: '12px 16px',
              display: 'flex',
              flexDirection: isMobile ? 'column' : 'row',
              alignItems: isMobile ? 'stretch' : 'center',
              justifyContent: 'space-between',
              flexWrap: 'wrap',
              gap: '10px'
            }}
          >
            <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
              <button
                onClick={() => setBizSubView('stock')}
                className="tab-btn"
                style={{
                  background: bizSubView === 'stock' ? '#34d399' : '#1f2937',
                  color: bizSubView === 'stock' ? '#030712' : '#fff',
                  fontSize: '12px',
                  flex: isMobile ? '1 1 calc(50% - 4px)' : '0 0 auto'
                }}
              >
                📋 Master Sheet ({currentSubCat})
              </button>
              <button
                onClick={() => setBizSubView('entries')}
                className="tab-btn"
                style={{
                  background: bizSubView === 'entries' ? '#34d399' : '#1f2937',
                  color: bizSubView === 'entries' ? '#030712' : '#fff',
                  fontSize: '12px',
                  flex: isMobile ? '1 1 calc(50% - 4px)' : '0 0 auto'
                }}
              >
                📝 Entries Log ({displayedEntries.length})
              </button>
            </div>
            <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
              <button
                onClick={() => setIsSharedModalOpen(true)}
                className="btn-primary"
                style={{
                  background: '#f59e0b',
                  color: '#030712',
                  fontSize: '12px',
                  padding: '8px 12px',
                  flex: isMobile ? '1 1 100%' : '0 0 auto'
                }}
              >
                + Shared Expense (Seed/Med)
              </button>
              <button
                onClick={openNewEntryModal}
                className="btn-primary"
                style={{
                  fontSize: '12px',
                  padding: '8px 14px',
                  flex: isMobile ? '1 1 100%' : '0 0 auto'
                }}
              >
                + Add Entry ({currentSubCat})
              </button>
            </div>
          </div>

          <div
            style={{
              display: 'flex',
              flexDirection: isMobile ? 'column' : 'row',
              gap: '10px',
              marginBottom: '16px',
              background: '#111827',
              padding: '10px 14px',
              borderRadius: '8px'
            }}
          >
            <input
              type="text"
              value={searchTerm}
              onChange={e => setSearchTerm(e.target.value)}
              placeholder="🔎 Search code / ring / notes..."
              className="form-control"
              style={{ flex: '1 1 200px', maxWidth: isMobile ? '100%' : '280px' }}
            />
            {bizSubView === 'entries' && (
              <select
                value={entryTypeFilter}
                onChange={e => setEntryTypeFilter(e.target.value)}
                className="form-control"
                style={{ maxWidth: isMobile ? '100%' : '200px' }}
              >
                <option value="ALL">All Entry Types</option>
                <option value="PURCHASE">PURCHASE</option>
                <option value="SALE">SALE</option>
                <option value="DEATH">DEATH</option>
                <option value="SHARED_EXPENSE">SHARED_EXPENSE</option>
              </select>
            )}
          </div>

          {bizSubView === 'stock' && (
            isMobile ? (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
                {displayedItems.length === 0 ? (
                  <div className="card" style={{ padding: '24px 14px', textAlign: 'center' }}>
                    <p style={{ margin: '0 0 12px 0', color: '#9ca3af', fontSize: '13px' }}>
                      {filteredItems.length === 0
                        ? `No items added in ${currentSubCat} yet.`
                        : 'Is search ke mutabiq koi item nahi mila.'}
                    </p>
                    <button type="button" onClick={openNewEntryModal} className="btn-primary" style={{ fontSize: '12px' }}>
                      + Add Entry ({currentSubCat})
                    </button>
                  </div>
                ) : (
                  displayedItems.map((item, idx) => (
                    <div
                      key={item.code}
                      className="card"
                      style={{
                        textAlign: 'left',
                        background: idx % 2 === 0 ? '#030712' : '#0b0f19',
                        padding: '14px'
                      }}
                    >
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '8px', marginBottom: '10px', borderBottom: '1px solid #1f2937', paddingBottom: '8px' }}>
                        <span
                          style={{ fontWeight: 'bold', color: '#38bdf8', cursor: 'pointer', textDecoration: 'underline', fontSize: '14px' }}
                          onClick={() => { setViewingItem(item); setIsViewModalOpen(true); }}
                        >
                          {item.code} 🔍
                        </span>
                        <span style={{ fontWeight: 'bold', color: '#34d399', fontSize: '13px' }}>
                          Stock Qty: {item.stock}
                        </span>
                      </div>

                      <div style={{ display: 'flex', flexDirection: 'column', gap: '6px', fontSize: '12px' }}>
                        <div>
                          <span style={{ color: '#9ca3af' }}>Purchase Date & Price: </span>
                          <strong style={{ color: '#f3f4f6' }}>{item.purchase_date} (Rs. {Number(item.purchase_price).toLocaleString()})</strong>
                        </div>
                        <div>
                          <span style={{ color: '#9ca3af' }}>Sale Date & Price: </span>
                          <strong style={{ color: '#f3f4f6' }}>{item.sale_date !== '-' ? `${item.sale_date} (Rs. {Number(item.sale_price).toLocaleString()})` : 'Not Sold Yet'}</strong>
                        </div>
                        <div>
                          <span style={{ color: '#9ca3af' }}>Shared Cost Impact: </span>
                          <strong style={{ color: '#f59e0b' }}>Rs. {Math.round(Number(item.shared_amount) || 0).toLocaleString()}</strong>
                          <span style={{ color: '#9ca3af' }}> (Avg Unit: Rs. {Math.round(Number(item.avg_cost) || 0).toLocaleString()})</span>
                        </div>
                        <div style={{ display: 'flex', justifyContent: 'space-between', gap: '10px', marginTop: '4px', paddingTop: '8px', borderTop: '1px solid #1f2937' }}>
                          <div>
                            <span style={{ color: '#9ca3af' }}>Total Cost: </span>
                            <strong style={{ color: '#f3f4f6' }}>{item.purchase_amount.toLocaleString()}</strong>
                          </div>
                          <div>
                            <span style={{ color: '#9ca3af' }}>Net Profit: </span>
                            <strong style={{ color: item.net_profit >= 0 ? '#34d399' : '#f87171' }}>{Math.round(item.net_profit).toLocaleString()}</strong>
                          </div>
                        </div>
                      </div>
                    </div>
                  ))
                )}
              </div>
            ) : (
              <div className="card" style={{ overflowX: 'auto', WebkitOverflowScrolling: 'touch', padding: 0 }}>
                <table style={{ width: '100%', minWidth: '720px', borderCollapse: 'collapse', textAlign: 'center', fontSize: '13px' }}>
                  <thead>
                    <tr style={{ background: '#1e3a8a', color: '#ffffff', borderBottom: '2px solid #3b82f6' }}>
                      <th style={{ padding: '12px', textAlign: 'left', borderRight: '1px solid #1f2937' }}>Code / Ring</th>
                      <th style={{ padding: '12px', borderRight: '1px solid #1f2937' }}>Purchase Date & Price</th>
                      <th style={{ padding: '12px', borderRight: '1px solid #1f2937' }}>Sale Date & Price</th>
                      <th style={{ padding: '12px', borderRight: '1px solid #1f2937', background: '#1d4ed8' }}>Stock Qty</th>
                      <th style={{ padding: '12px', borderRight: '1px solid #1f2937' }}>Shared Cost</th>
                      <th style={{ padding: '12px', borderRight: '1px solid #1f2937' }}>Total Cost</th>
                      <th style={{ padding: '12px', color: '#34d399' }}>Net Profit</th>
                    </tr>
                  </thead>
                  <tbody>
                    {displayedItems.length === 0 ? (
                      <tr>
                        <td colSpan="7" style={{ padding: '30px', textAlign: 'center', color: '#9ca3af' }}>
                          {filteredItems.length === 0 ? `No items added in ${currentSubCat} yet.` : 'No matching items found.'}
                        </td>
                      </tr>
                    ) : (
                      displayedItems.map((item, idx) => (
                        <tr key={item.code} style={{ borderBottom: '1px solid #1f2937', background: idx % 2 === 0 ? '#030712' : '#0b0f19' }}>
                          <td style={{ padding: '10px 12px', textAlign: 'left', fontWeight: 'bold', color: '#38bdf8', borderRight: '1px solid #1f2937', cursor: 'pointer', textDecoration: 'underline', whiteSpace: 'nowrap' }} onClick={() => { setViewingItem(item); setIsViewModalOpen(true); }}>
                            {item.code} 🔍
                          </td>
                          <td style={{ padding: '10px 12px', borderRight: '1px solid #1f2937', fontSize: '12px', whiteSpace: 'nowrap' }}>{item.purchase_date} (Rs. {Number(item.purchase_price).toLocaleString()})</td>
                          <td style={{ padding: '10px 12px', borderRight: '1px solid #1f2937', fontSize: '12px', whiteSpace: 'nowrap' }}>{item.sale_date !== '-' ? `${item.sale_date} (Rs. {Number(item.sale_price).toLocaleString()})` : 'Not Sold Yet'}</td>
                          <td style={{ padding: '10px 12px', fontWeight: 'bold', color: '#34d399', borderRight: '1px solid #1f2937', whiteSpace: 'nowrap' }}>{item.stock}</td>
                          <td style={{ padding: '10px 12px', color: '#f59e0b', borderRight: '1px solid #1f2937', whiteSpace: 'nowrap' }}>Rs. {Math.round(Number(item.shared_amount) || 0).toLocaleString()}</td>
                          <td style={{ padding: '10px 12px', borderRight: '1px solid #1f2937', whiteSpace: 'nowrap' }}>{item.purchase_amount.toLocaleString()}</td>
                          <td style={{ padding: '10px 12px', fontWeight: 'bold', color: item.net_profit >= 0 ? '#34d399' : '#f87171', whiteSpace: 'nowrap' }}>{Math.round(item.net_profit).toLocaleString()}</td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
            )
          )}

          {bizSubView === 'entries' && (
            isMobile ? (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
                {displayedEntries.length === 0 ? (
                  <div className="card" style={{ padding: '24px 14px', textAlign: 'center' }}>
                    <p style={{ margin: '0 0 12px 0', color: '#9ca3af', fontSize: '13px' }}>No entries found.</p>
                    <button type="button" onClick={openNewEntryModal} className="btn-primary" style={{ fontSize: '12px' }}>
                      + Add Entry ({currentSubCat})
                    </button>
                  </div>
                ) : (
                  displayedEntries.map(e => (
                    <div key={e.id} className="card" style={{ textAlign: 'left', background: '#0b0f19', padding: '14px' }}>
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '8px', marginBottom: '8px', borderBottom: '1px solid #1f2937', paddingBottom: '8px' }}>
                        <span style={{ fontWeight: 'bold', color: '#38bdf8', fontSize: '14px' }}>{e.code}</span>
                        <span style={{ color: e.entry_type === 'PURCHASE' ? '#38bdf8' : '#34d399', fontWeight: 'bold', fontSize: '12px' }}>{e.entry_type}</span>
                      </div>
                      <div style={{ display: 'flex', flexDirection: 'column', gap: '5px', fontSize: '12px', marginBottom: '10px' }}>
                        <div><span style={{ color: '#9ca3af' }}>Date: </span><strong>{e.date}</strong></div>
                        <div><span style={{ color: '#9ca3af' }}>QTY: </span><strong>{e.qty}</strong></div>
                        <div><span style={{ color: '#9ca3af' }}>Amount (Rs.): </span><strong>{Number(e.amount).toLocaleString()}</strong></div>
                        {e.notes && <div><span style={{ color: '#9ca3af' }}>Notes: </span><span style={{ color: '#d1d5db' }}>{e.notes}</span></div>}
                      </div>
                      <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
                        <button
                          onClick={() => setInspectedEntry(e)}
                          style={{ background: '#38bdf8', color: '#030712', border: 'none', padding: '7px 10px', borderRadius: '6px', cursor: 'pointer', fontWeight: 'bold', fontSize: '12px', flex: 1 }}
                        >
                          🔍 View
                        </button>
                        {e.entry_type !== 'SHARED_EXPENSE' && (
                          <button
                            onClick={() => {
                              setEditingEntry(e);
                              setEntryForm({ date: e.date, code: e.code, entry_type: e.entry_type, qty: e.qty, amount: e.amount, account_id: e.account_id?.toString() || '1', notes: e.notes || '' });
                              setIsEntryModalOpen(true);
                            }}
                            style={{ background: '#f59e0b', color: '#030712', border: 'none', padding: '7px 10px', borderRadius: '6px', cursor: 'pointer', fontWeight: 'bold', fontSize: '12px', flex: 1 }}
                          >
                            ✏️ Edit
                          </button>
                        )}
                        <button
                          onClick={() => handleDeleteEntry(e.id)}
                          style={{ background: '#f87171', color: '#030712', border: 'none', padding: '7px 10px', borderRadius: '6px', cursor: 'pointer', fontWeight: 'bold', fontSize: '12px', flex: 1 }}
                        >
                          🗑️ Delete
                        </button>
                      </div>
                    </div>
                  ))
                )}
              </div>
            ) : (
              <div className="card" style={{ overflowX: 'auto', WebkitOverflowScrolling: 'touch', padding: 0 }}>
                <table style={{ width: '100%', minWidth: '580px', borderCollapse: 'collapse', textAlign: 'left', fontSize: '13px' }}>
                  <thead>
                    <tr style={{ background: '#030712', color: '#9ca3af', borderBottom: '1px solid #1f2937' }}>
                      <th style={{ padding: '12px' }}>Date</th>
                      <th style={{ padding: '12px' }}>Code / Ring</th>
                      <th style={{ padding: '12px' }}>Type</th>
                      <th style={{ padding: '12px' }}>QTY</th>
                      <th style={{ padding: '12px' }}>Amount (Rs.)</th>
                      <th style={{ padding: '12px' }}>Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {displayedEntries.length === 0 ? (
                      <tr>
                        <td colSpan="6" style={{ padding: '28px', textAlign: 'center', color: '#9ca3af' }}>No entries found.</td>
                      </tr>
                    ) : (
                      displayedEntries.map(e => (
                        <tr key={e.id} style={{ borderBottom: '1px solid #1f2937' }}>
                          <td style={{ padding: '12px', whiteSpace: 'nowrap' }}>{e.date}</td>
                          <td style={{ padding: '12px', fontWeight: 'bold', color: '#38bdf8', whiteSpace: 'nowrap' }}>{e.code}</td>
                          <td style={{ padding: '12px', color: e.entry_type === 'PURCHASE' ? '#38bdf8' : '#34d399', fontWeight: 'bold', whiteSpace: 'nowrap' }}>{e.entry_type}</td>
                          <td style={{ padding: '12px', whiteSpace: 'nowrap' }}>{e.qty}</td>
                          <td style={{ padding: '12px', whiteSpace: 'nowrap' }}>{Number(e.amount).toLocaleString()}</td>
                          <td style={{ padding: '12px', display: 'flex', gap: '6px', flexWrap: 'nowrap', whiteSpace: 'nowrap' }}>
                            <button
                              onClick={() => setInspectedEntry(e)}
                              style={{ background: '#38bdf8', color: '#030712', border: 'none', padding: '5px 8px', borderRadius: '4px', cursor: 'pointer', fontWeight: 'bold', fontSize: '11px' }}
                            >
                              🔍 View
                            </button>

                            {e.entry_type !== 'SHARED_EXPENSE' && (
                              <button
                                onClick={() => {
                                  setEditingEntry(e);
                                  setEntryForm({ date: e.date, code: e.code, entry_type: e.entry_type, qty: e.qty, amount: e.amount, account_id: e.account_id?.toString() || '1', notes: e.notes || '' });
                                  setIsEntryModalOpen(true);
                                }}
                                style={{ background: '#f59e0b', color: '#030712', border: 'none', padding: '5px 8px', borderRadius: '4px', cursor: 'pointer', fontWeight: 'bold', fontSize: '11px' }}
                              >
                                ✏️ Edit
                              </button>
                            )}

                            <button
                              onClick={() => handleDeleteEntry(e.id)}
                              style={{ background: '#f87171', color: '#030712', border: 'none', padding: '5px 8px', borderRadius: '4px', cursor: 'pointer', fontWeight: 'bold', fontSize: '11px' }}
                            >
                              🗑️ Delete
                            </button>
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
            )
          )}
        </div>
      ) : (
        <div>
          <div
            style={{
              display: 'flex',
              flexDirection: isMobile ? 'column' : 'row',
              justifyContent: 'space-between',
              alignItems: isMobile ? 'stretch' : 'center',
              gap: '10px',
              marginBottom: '16px'
            }}
          >
            <h3 style={{ margin: 0, fontSize: '16px', color: '#facc15' }}>🧬 Bird Breeding Pairs & Clutch Records</h3>
            <button onClick={() => setIsPairModalOpen(true)} className="btn-primary" style={{ background: '#facc15', color: '#030712', width: isMobile ? '100%' : 'auto' }}>+ Add Breeding Pair</button>
          </div>

          {birdPairs.length === 0 ? (
            <div className="card" style={{ textAlign: 'center', padding: '28px 16px' }}>
              <p style={{ margin: '0 0 12px 0', color: '#9ca3af', fontSize: '13px' }}>Abhi koi breeding pair add nahi hua.</p>
              <button type="button" onClick={() => setIsPairModalOpen(true)} className="btn-primary" style={{ background: '#facc15', color: '#030712', fontSize: '12px' }}>
                + Add Breeding Pair
              </button>
            </div>
          ) : (
            <div className="summary-grid" style={{ gridTemplateColumns: 'minmax(0, 1fr)', gap: '16px' }}>
              {birdPairs.map(pair => {
                const pairClutches = birdClutches.filter(c => c.pair_id === pair.id);
                const totalEggsLaid = pairClutches.reduce((sum, c) => sum + (Number(c.total_eggs) || 0), 0);
                const totalFertile = pairClutches.reduce((sum, c) => sum + (Number(c.fertile_eggs) || 0), 0);
                const totalBabies = pairClutches.reduce((sum, c) => sum + (Number(c.babies_hatched) || 0), 0);
                const hatchRatePct = totalEggsLaid > 0 ? Math.round((totalBabies / totalEggsLaid) * 100) : 0;
                const fertilityPct = totalEggsLaid > 0 ? Math.round((totalFertile / totalEggsLaid) * 100) : 0;
                const maleStock = birdStockItems.find(i => i.code === pair.male_code);
                const femaleStock = birdStockItems.find(i => i.code === pair.female_code);

                return (
                  <div key={pair.id} className="card" style={{ textAlign: 'left', borderLeft: '4px solid #facc15', background: '#0b0f19' }}>
                    <div
                      style={{
                        display: 'flex',
                        flexDirection: isMobile ? 'column' : 'row',
                        justifyContent: 'space-between',
                        alignItems: isMobile ? 'stretch' : 'center',
                        gap: '8px',
                        marginBottom: '10px'
                      }}
                    >
                      <div style={{ display: 'flex', alignItems: 'center', flexWrap: 'wrap', gap: '8px' }}>
                        <span className="badge" style={{ background: '#facc15', color: '#030712', fontWeight: 'bold', marginLeft: 0 }}>
                          Cage #{pair.cage_no} ({pair.mutation})
                        </span>
                        <span
                          style={{
                            fontSize: '11px',
                            fontWeight: 'bold',
                            padding: '3px 8px',
                            borderRadius: '999px',
                            background: hatchRatePct >= 50 ? 'rgba(52, 211, 153, 0.16)' : 'rgba(250, 204, 21, 0.16)',
                            color: hatchRatePct >= 50 ? '#34d399' : '#facc15'
                          }}
                        >
                          Hatch Rate: {hatchRatePct}%
                        </span>
                        <span
                          style={{
                            fontSize: '11px',
                            fontWeight: 'bold',
                            padding: '3px 8px',
                            borderRadius: '999px',
                            background: 'rgba(56, 189, 248, 0.16)',
                            color: '#38bdf8'
                          }}
                        >
                          Fertility: {fertilityPct}%
                        </span>
                      </div>
                      <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
                        <button
                          type="button"
                          onClick={() => { setSelectedPairForClutch(pair); setIsClutchModalOpen(true); }}
                          style={{ background: '#34d399', border: 'none', padding: '6px 10px', borderRadius: '4px', cursor: 'pointer', fontWeight: 'bold', fontSize: '12px', color: '#030712', flex: isMobile ? '1 1 auto' : '0 0 auto' }}
                        >
                          + Add Egg / Clutch
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            if (onRequestDeletePair) {
                              onRequestDeletePair(pair);
                            } else {
                              fetch(`${API_URL}/api/bird-breeding/pairs/${pair.id}`, { method: 'DELETE' }).then(fetchData);
                            }
                          }}
                          style={{ background: '#f87171', border: 'none', padding: '6px 10px', borderRadius: '4px', cursor: 'pointer', color: '#030712', fontWeight: 'bold', fontSize: '12px' }}
                        >
                          🗑️
                        </button>
                      </div>
                    </div>

                    <div className="grid-2" style={{ gridTemplateColumns: isMobile ? '1fr' : 'repeat(2, minmax(0, 1fr))', gap: '10px', marginBottom: '12px', fontSize: '13px' }}>
                      <div style={{ background: '#030712', padding: '8px', borderRadius: '6px', overflowWrap: 'anywhere' }}>
                        <strong style={{ color: '#38bdf8' }}>Male Code:</strong> {pair.male_code}
                        <div style={{ fontSize: '11px', color: '#9ca3af', marginTop: '2px' }}>
                          Pur: {maleStock ? maleStock.purchase_date : 'N/A'} | Rs. {maleStock ? Number(maleStock.purchase_price).toLocaleString() : '0'}
                        </div>
                      </div>
                      <div style={{ background: '#030712', padding: '8px', borderRadius: '6px', overflowWrap: 'anywhere' }}>
                        <strong style={{ color: '#ec4899' }}>Female Code:</strong> {pair.female_code}
                        <div style={{ fontSize: '11px', color: '#9ca3af', marginTop: '2px' }}>
                          Pur: {femaleStock ? femaleStock.purchase_date : 'N/A'} | Rs. {femaleStock ? Number(femaleStock.purchase_price).toLocaleString() : '0'}
                        </div>
                      </div>
                    </div>

                    <div style={{ display: 'flex', flexWrap: 'wrap', gap: '15px', fontSize: '12px', color: '#9ca3af', marginBottom: '10px' }}>
                      <span>🥚 Total Eggs: <strong style={{ color: '#f3f4f6' }}>{totalEggsLaid}</strong></span>
                      <span>🐣 Total Babies: <strong style={{ color: '#34d399' }}>{totalBabies}</strong></span>
                      <span>📊 Clutches: <strong style={{ color: '#f3f4f6' }}>{pairClutches.length}</strong></span>
                    </div>

                    {pairClutches.length > 0 && (
                      <div style={{ marginTop: '8px', overflowX: 'auto', WebkitOverflowScrolling: 'touch' }}>
                        <table style={{ width: '100%', minWidth: '420px', borderCollapse: 'collapse', textAlign: 'left', fontSize: '12px' }}>
                          <thead>
                            <tr style={{ background: '#030712', color: '#9ca3af', borderBottom: '1px solid #1f2937' }}>
                              <th style={{ padding: '6px' }}>Lay Date</th>
                              <th style={{ padding: '6px' }}>Eggs</th>
                              <th style={{ padding: '6px' }}>Fertile</th>
                              <th style={{ padding: '6px' }}>DIS</th>
                              <th style={{ padding: '6px', color: '#34d399' }}>Hatched</th>
                              <th style={{ padding: '6px' }}>Action</th>
                            </tr>
                          </thead>
                          <tbody>
                            {pairClutches.map(c => (
                              <tr key={c.id} style={{ borderBottom: '1px solid #1f2937' }}>
                                <td style={{ padding: '6px', whiteSpace: 'nowrap' }}>{c.lay_date}</td>
                                <td style={{ padding: '6px', whiteSpace: 'nowrap' }}>{c.total_eggs}</td>
                                <td style={{ padding: '6px', whiteSpace: 'nowrap' }}>{c.fertile_eggs}</td>
                                <td style={{ padding: '6px', color: '#f87171', whiteSpace: 'nowrap' }}>{c.dead_in_shell}</td>
                                <td style={{ padding: '6px', color: '#34d399', fontWeight: 'bold', whiteSpace: 'nowrap' }}>{c.babies_hatched}</td>
                                <td style={{ padding: '6px', whiteSpace: 'nowrap' }}>
                                  <button
                                    type="button"
                                    onClick={() => {
                                      if (onRequestDeleteClutch) {
                                        onRequestDeleteClutch(c);
                                      } else {
                                        fetch(`${API_URL}/api/bird-breeding/clutches/${c.id}`, { method: 'DELETE' }).then(fetchData);
                                      }
                                    }}
                                    style={{ background: '#f87171', border: 'none', padding: '2px 6px', borderRadius: '3px', cursor: 'pointer', color: '#030712', fontSize: '10px' }}
                                  >
                                    🗑️
                                  </button>
                                </td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {inspectedEntry && (
        <div className="modal-overlay" style={{ zIndex: 1400 }}>
          <div className="modal-content" style={{ maxWidth: '420px', textAlign: 'left' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '12px', borderBottom: '1px solid #1f2937', paddingBottom: '10px' }}>
              <h3 style={{ margin: 0, color: '#38bdf8', fontSize: '15px' }}>Entry Details — {inspectedEntry.code}</h3>
              <button
                type="button"
                onClick={() => setInspectedEntry(null)}
                style={{ background: 'none', border: 'none', color: '#9ca3af', cursor: 'pointer', fontSize: '18px' }}
              >
                ✕
              </button>
            </div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '8px', fontSize: '13px', color: '#d1d5db' }}>
              <div><strong style={{ color: '#9ca3af' }}>Date:</strong> {inspectedEntry.date}</div>
              <div><strong style={{ color: '#9ca3af' }}>Category:</strong> {inspectedEntry.sub_category || inspectedEntry.business_type}</div>
              <div><strong style={{ color: '#9ca3af' }}>Type:</strong> {inspectedEntry.entry_type}</div>
              <div><strong style={{ color: '#9ca3af' }}>Quantity:</strong> {inspectedEntry.qty}</div>
              <div><strong style={{ color: '#9ca3af' }}>Amount:</strong> Rs. {Number(inspectedEntry.amount).toLocaleString()}</div>
              <div><strong style={{ color: '#9ca3af' }}>Notes:</strong> {inspectedEntry.notes || 'None'}</div>
            </div>
            <button
              type="button"
              onClick={() => setInspectedEntry(null)}
              className="btn-primary"
              style={{ width: '100%', marginTop: '16px', background: '#374151' }}
            >
              Close
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
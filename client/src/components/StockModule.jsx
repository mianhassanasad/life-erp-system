const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000';

export default function StockModule({
  businessTab, setBusinessTab, storeCategories, storeSubCategory, setStoreSubCategory,
  birdSubTab, setBirdSubTab, bizSubView, setBizSubView, setIsSharedModalOpen,
  setIsEntryModalOpen, setEditingEntry, setEntryForm, accounts, currentSubCat,
  filteredItems, filteredEntries, birdPairs, birdClutches, birdStockItems,
  setIsPairModalOpen, setSelectedPairForClutch, setIsClutchModalOpen, setViewingItem, setIsViewModalOpen,
  handleDeleteEntry, fetchData
}) {
  return (
    <div>
      <div style={{ display: 'flex', gap: '10px', marginBottom: '15px' }}>
        <button onClick={() => setBusinessTab('Store')} className={`tab-btn ${businessTab === 'Store' ? 'active' : ''}`}>🛍️ Store</button>
        <button onClick={() => setBusinessTab('Goat Farming')} className={`tab-btn ${businessTab === 'Goat Farming' ? 'active' : ''}`}>🐐 Goat Farming</button>
        <button onClick={() => setBusinessTab('Bird Business')} className={`tab-btn ${businessTab === 'Bird Business' ? 'active' : ''}`}>🦜 Bird Business</button>
      </div>

      {businessTab === 'Store' && (
        <div style={{ display: 'flex', gap: '8px', marginBottom: '16px', flexWrap: 'wrap' }}>
          {storeCategories.map(cat => (
            <button key={cat} onClick={() => setStoreSubCategory(cat)} className="tab-btn" style={{ fontSize: '12px', padding: '6px 12px', background: storeSubCategory === cat ? '#38bdf8' : '#1f2937', color: storeSubCategory === cat ? '#030712' : '#f3f4f6' }}>
              {cat}
            </button>
          ))}
        </div>
      )}

      {businessTab === 'Bird Business' && (
        <div style={{ display: 'flex', gap: '10px', marginBottom: '16px' }}>
          <button onClick={() => setBirdSubTab('stock')} className={`tab-btn ${birdSubTab === 'stock' ? 'active' : ''}`} style={{ background: birdSubTab === 'stock' ? '#38bdf8' : '#1f2937', color: birdSubTab === 'stock' ? '#030712' : '#fff' }}>📦 Bird Stock & Purchase/Sale</button>
          <button onClick={() => setBirdSubTab('breeding')} className={`tab-btn ${birdSubTab === 'breeding' ? 'active' : ''}`} style={{ background: birdSubTab === 'breeding' ? '#facc15' : '#1f2937', color: birdSubTab === 'breeding' ? '#030712' : '#fff' }}>🧬 Breeding Pairs & Eggs Record</button>
        </div>
      )}

      {businessTab !== 'Bird Business' || birdSubTab === 'stock' ? (
        <div>
          <div className="header" style={{ marginBottom: '16px', padding: '12px 16px', display: 'flex', justifyContent: 'space-between', flexWrap: 'wrap', gap: '10px' }}>
            <div style={{ display: 'flex', gap: '8px' }}>
              <button onClick={() => setBizSubView('stock')} className="tab-btn" style={{ background: bizSubView === 'stock' ? '#34d399' : '#1f2937', color: bizSubView === 'stock' ? '#030712' : '#fff', fontSize: '12px' }}>📋 Master Sheet ({currentSubCat})</button>
              <button onClick={() => setBizSubView('entries')} className="tab-btn" style={{ background: bizSubView === 'entries' ? '#34d399' : '#1f2937', color: bizSubView === 'entries' ? '#030712' : '#fff', fontSize: '12px' }}>📝 Entries Log ({filteredEntries.length})</button>
            </div>
            <div style={{ display: 'flex', gap: '8px' }}>
              <button onClick={() => setIsSharedModalOpen(true)} className="btn-primary" style={{ background: '#f59e0b', color: '#030712', fontSize: '12px', padding: '6px 12px' }}>+ Shared Expense (Seed/Med)</button>
              <button onClick={() => {
                setEditingEntry(null);
                setEntryForm({ date: new Date().toISOString().split('T')[0], code: '', entry_type: 'PURCHASE', qty: 1, amount: '', account_id: accounts[0]?.id.toString() || '1', notes: '' });
                setIsEntryModalOpen(true);
              }} className="btn-primary" style={{ fontSize: '12px', padding: '6px 14px' }}>+ Add Entry ({currentSubCat})</button>
            </div>
          </div>

          {bizSubView === 'stock' && (
            <div className="card" style={{ overflowX: 'auto', padding: 0 }}>
              <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'center', fontSize: '13px' }}>
                <thead>
                  <tr style={{ background: '#1e3a8a', color: '#ffffff', borderBottom: '2px solid #3b82f6' }}>
                    <th style={{ padding: '12px', textAlign: 'left', borderRight: '1px solid #1f2937' }}>code / Ring</th>
                    <th style={{ padding: '12px', borderRight: '1px solid #1f2937' }}>Purchase Date & Price</th>
                    <th style={{ padding: '12px', borderRight: '1px solid #1f2937' }}>Sale Date & Price</th>
                    <th style={{ padding: '12px', borderRight: '1px solid #1f2937', background: '#1d4ed8' }}>Stock Qty</th>
                    <th style={{ padding: '12px', borderRight: '1px solid #1f2937' }}>Total Cost</th>
                    <th style={{ padding: '12px', color: '#34d399' }}>Net Profit</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredItems.length === 0 ? (
                    <tr><td colSpan="6" style={{ padding: '30px', textAlign: 'center', color: '#6b7280' }}>No items added in {currentSubCat} yet.</td></tr>
                  ) : (
                    filteredItems.map((item, idx) => (
                      <tr key={item.code} style={{ borderBottom: '1px solid #1f2937', background: idx % 2 === 0 ? '#030712' : '#0b0f19' }}>
                        <td style={{ padding: '10px 12px', textAlign: 'left', fontWeight: 'bold', color: '#38bdf8', borderRight: '1px solid #1f2937', cursor: 'pointer', textDecoration: 'underline' }} onClick={() => { setViewingItem(item); setIsViewModalOpen(true); }}>
                          {item.code} 🔍
                        </td>
                        <td style={{ padding: '10px 12px', borderRight: '1px solid #1f2937', fontSize: '12px' }}>{item.purchase_date} (Rs. {Number(item.purchase_price).toLocaleString()})</td>
                        <td style={{ padding: '10px 12px', borderRight: '1px solid #1f2937', fontSize: '12px' }}>{item.sale_date !== '-' ? `${item.sale_date} (Rs. ${Number(item.sale_price).toLocaleString()})` : 'Not Sold Yet'}</td>
                        <td style={{ padding: '10px 12px', fontWeight: 'bold', color: '#34d399', borderRight: '1px solid #1f2937' }}>{item.stock}</td>
                        <td style={{ padding: '10px 12px', borderRight: '1px solid #1f2937' }}>{item.purchase_amount.toLocaleString()}</td>
                        <td style={{ padding: '10px 12px', fontWeight: 'bold', color: item.net_profit >= 0 ? '#34d399' : '#f87171' }}>{Math.round(item.net_profit).toLocaleString()}</td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          )}

          {bizSubView === 'entries' && (
            <div className="card" style={{ padding: 0 }}>
              <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left', fontSize: '13px' }}>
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
                  {filteredEntries.map(e => (
                    <tr key={e.id} style={{ borderBottom: '1px solid #1f2937' }}>
                      <td style={{ padding: '12px' }}>{e.date}</td>
                      <td style={{ padding: '12px', fontWeight: 'bold', color: '#38bdf8' }}>{e.code}</td>
                      <td style={{ padding: '12px', color: e.entry_type === 'PURCHASE' ? '#38bdf8' : '#34d399', fontWeight: 'bold' }}>{e.entry_type}</td>
                      <td style={{ padding: '12px' }}>{e.qty}</td>
                      <td style={{ padding: '12px' }}>{Number(e.amount).toLocaleString()}</td>
                      <td style={{ padding: '12px', display: 'flex', gap: '6px' }}>
                        {/* VIEW BUTTON */}
                        <button onClick={() => {
                          alert(`Entry Details:\nCode: ${e.code}\nType: ${e.entry_type}\nQty: ${e.qty}\nAmount: Rs. ${e.amount}\nDate: ${e.date}\nNotes: ${e.notes || 'None'}`);
                        }} style={{ background: '#38bdf8', color: '#030712', border: 'none', padding: '4px 8px', borderRadius: '4px', cursor: 'pointer', fontWeight: 'bold', fontSize: '11px' }}>🔍 View</button>
                        
                        {/* EDIT BUTTON */}
                        {e.entry_type !== 'SHARED_EXPENSE' && (
                          <button onClick={() => {
                            setEditingEntry(e);
                            setEntryForm({ date: e.date, code: e.code, entry_type: e.entry_type, qty: e.qty, amount: e.amount, account_id: e.account_id?.toString() || '1', notes: e.notes || '' });
                            setIsEntryModalOpen(true);
                          }} style={{ background: '#f59e0b', color: '#030712', border: 'none', padding: '4px 8px', borderRadius: '4px', cursor: 'pointer', fontWeight: 'bold', fontSize: '11px' }}>✏️ Edit</button>
                        )}

                        {/* DELETE BUTTON */}
                        <button onClick={() => handleDeleteEntry(e.id)} style={{ background: '#f87171', color: '#030712', border: 'none', padding: '4px 8px', borderRadius: '4px', cursor: 'pointer', fontWeight: 'bold', fontSize: '11px' }}>🗑️ Delete</button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      ) : (
        <div>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '16px' }}>
            <h3 style={{ margin: 0, fontSize: '16px', color: '#facc15' }}>🧬 Bird Breeding Pairs & Clutch Records</h3>
            <button onClick={() => setIsPairModalOpen(true)} className="btn-primary" style={{ background: '#facc15', color: '#030712' }}>+ Add Breeding Pair</button>
          </div>

          <div className="summary-grid" style={{ gridTemplateColumns: 'repeat(1, 1fr)', gap: '16px' }}>
            {birdPairs.map(pair => {
              const pairClutches = birdClutches.filter(c => c.pair_id === pair.id);
              const totalEggsLaid = pairClutches.reduce((sum, c) => sum + Number(c.total_eggs), 0);
              const totalBabies = pairClutches.reduce((sum, c) => sum + Number(c.babies_hatched), 0);
              const maleStock = birdStockItems.find(i => i.code === pair.male_code);
              const femaleStock = birdStockItems.find(i => i.code === pair.female_code);

              return (
                <div key={pair.id} className="card" style={{ textAlign: 'left', borderLeft: '4px solid #facc15', background: '#0b0f19' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '10px' }}>
                    <span className="badge" style={{ background: '#facc15', color: '#030712', fontWeight: 'bold' }}>Cage #{pair.cage_no} ({pair.mutation})</span>
                    <div style={{ display: 'flex', gap: '8px' }}>
                      <button onClick={() => { setSelectedPairForClutch(pair); setIsClutchModalOpen(true); }} style={{ background: '#34d399', border: 'none', padding: '4px 10px', borderRadius: '4px', cursor: 'pointer', fontWeight: 'bold', fontSize: '12px', color: '#030712' }}>+ Add Egg / Clutch</button>
                      <button onClick={() => {
                        if(window.confirm('Delete pair?')) fetch(`${API_URL}/api/bird-breeding/pairs/${pair.id}`, { method: 'DELETE' }).then(fetchData);
                      }} style={{ background: '#f87171', border: 'none', padding: '4px 8px', borderRadius: '4px', cursor: 'pointer', color: '#030712', fontWeight: 'bold', fontSize: '12px' }}>🗑️</button>
                    </div>
                  </div>

                  <div className="grid-2" style={{ gap: '10px', marginBottom: '12px', fontSize: '13px' }}>
                    <div style={{ background: '#030712', padding: '8px', borderRadius: '6px' }}>
                      <strong style={{ color: '#38bdf8' }}>Male Code:</strong> {pair.male_code}
                      <div style={{ fontSize: '11px', color: '#9ca3af', marginTop: '2px' }}>
                        Pur: {maleStock ? maleStock.purchase_date : 'N/A'} | Rs. {maleStock ? Number(maleStock.purchase_price).toLocaleString() : '0'}
                      </div>
                    </div>
                    <div style={{ background: '#030712', padding: '8px', borderRadius: '6px' }}>
                      <strong style={{ color: '#ec4899' }}>Female Code:</strong> {pair.female_code}
                      <div style={{ fontSize: '11px', color: '#9ca3af', marginTop: '2px' }}>
                        Pur: {femaleStock ? femaleStock.purchase_date : 'N/A'} | Rs. {femaleStock ? Number(femaleStock.purchase_price).toLocaleString() : '0'}
                      </div>
                    </div>
                  </div>

                  <div style={{ display: 'flex', gap: '15px', fontSize: '12px', color: '#9ca3af', marginBottom: '10px' }}>
                    <span>🥚 Total Eggs: <strong style={{ color: '#f3f4f6' }}>{totalEggsLaid}</strong></span>
                    <span>🐣 Total Babies: <strong style={{ color: '#34d399' }}>{totalBabies}</strong></span>
                  </div>

                  {pairClutches.length > 0 && (
                    <div style={{ marginTop: '8px', overflowX: 'auto' }}>
                      <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left', fontSize: '12px' }}>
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
                              <td style={{ padding: '6px' }}>{c.lay_date}</td>
                              <td style={{ padding: '6px' }}>{c.total_eggs}</td>
                              <td style={{ padding: '6px' }}>{c.fertile_eggs}</td>
                              <td style={{ padding: '6px', color: '#f87171' }}>{c.dead_in_shell}</td>
                              <td style={{ padding: '6px', color: '#34d399', fontWeight: 'bold' }}>{c.babies_hatched}</td>
                              <td style={{ padding: '6px' }}>
                                <button onClick={() => {
                                  if(window.confirm('Delete clutch?')) fetch(`${API_URL}/api/bird-breeding/clutches/${c.id}`, { method: 'DELETE' }).then(fetchData);
                                }} style={{ background: '#f87171', border: 'none', padding: '2px 6px', borderRadius: '3px', cursor: 'pointer', color: '#030712', fontSize: '10px' }}>🗑️</button>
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
        </div>
      )}
    </div>
  );
}
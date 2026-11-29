import { useState, useEffect, useRef } from 'react';

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000';
const STORE_NAME = 'HUSNAURA';
const STORE_LOGO_URL = '/husnaura-logo.png';// Apne store logo ka URL yahan set karein (e.g. '/husnaura-logo.png')

function parseSimpleCSV(text) {
  const lines = text.split(/\r?\n/).map(l => l.trim()).filter(Boolean);
  if (lines.length < 2) return [];
  const splitRow = (line) => {
    const res = [];
    let cur = '';
    let inQuotes = false;
    for (let i = 0; i < line.length; i++) {
      const ch = line[i];
      if (ch === '"') {
        inQuotes = !inQuotes;
      } else if (ch === ',' && !inQuotes) {
        res.push(cur.trim());
        cur = '';
      } else {
        cur += ch;
      }
    }
    res.push(cur.trim());
    return res;
  };

  const headers = splitRow(lines[0]).map(h => h.replace(/^"|"$/g, '').trim());
  return lines.slice(1).map(line => {
    const vals = splitRow(line);
    const obj = {};
    headers.forEach((h, idx) => {
      obj[h] = (vals[idx] || '').replace(/^"|"$/g, '').trim();
    });
    return obj;
  });
}

export default function StockModule({
  businessTab, setBusinessTab, storeCategories, storeSubCategory, setStoreSubCategory,
  birdSubTab, setBirdSubTab, bizSubView, setBizSubView, setIsSharedModalOpen,
  setIsEntryModalOpen, setEditingEntry, setEntryForm, accounts, currentSubCat,
  filteredItems, filteredEntries, birdPairs, birdClutches, birdStockItems,
  setIsPairModalOpen, setSelectedPairForClutch, setIsClutchModalOpen, setViewingItem, setIsViewModalOpen,
  handleDeleteEntry, onRequestDeletePair, onRequestDeleteClutch, fetchData, showToast
}) {
  const [isMobile, setIsMobile] = useState(
    typeof window !== 'undefined' ? window.innerWidth <= 640 : false
  );
  const [searchTerm, setSearchTerm] = useState('');
  const [entryTypeFilter, setEntryTypeFilter] = useState('ALL');
  const [inspectedEntry, setInspectedEntry] = useState(null);
  const [isImporting, setIsImporting] = useState(false);
  const fileInputRef = useRef(null);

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

  const handleCSVFileSelect = async (e) => {
    const file = e.target.files?.[0];
    if (!file || isImporting) return;
    setIsImporting(true);
    try {
      const text = await file.text();
      const rows = parseSimpleCSV(text);
      if (rows.length === 0) {
        throw new Error('CSV file mein koi valid rows nahi milein.');
      }
      const res = await fetch(`${API_URL}/api/erp/entries/bulk`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          rows,
          default_date: new Date().toISOString().split('T')[0],
          account_id: accounts[0]?.id || 1,
          affect_account: false
        })
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Bulk import fail ho gaya.');
      showToast && showToast(`${data.count} entries import ho gayin.`);
      fetchData && await fetchData();
    } catch (err) {
      showToast && showToast(err.message || 'CSV import mein masla aaya.', 'error');
    } finally {
      setIsImporting(false);
      if (fileInputRef.current) fileInputRef.current.value = '';
    }
  };

  const printEntryReceipt = (entry) => {
    const win = window.open('', '_blank', 'width=440,height=600');
    if (!win) return;

    const bizName = entry.business_type || businessTab || STORE_NAME;
    const subCat = entry.sub_category || currentSubCat || '';
    const subLabel =
      bizName === 'Store'
        ? `${STORE_NAME}${subCat ? ` — ${subCat}` : ''}`
        : `${bizName}${subCat && subCat !== bizName ? ` — ${subCat}` : ''}`;

    const logoMarkup = STORE_LOGO_URL
      ? `<img src="${STORE_LOGO_URL}" alt="${STORE_NAME}" style="width:44px;height:44px;object-fit:contain;border-radius:8px;border:1px solid #e5e7eb;" />`
      : `<div style="width:44px;height:44px;border-radius:10px;background:#10b981;color:#030712;display:flex;align-items:center;justify-content:center;font-weight:800;font-size:16px;letter-spacing:0.5px;">${STORE_NAME.slice(0, 2).toUpperCase()}</div>`;

    win.document.write(`
      <html>
        <head>
          <title>${STORE_NAME} Receipt - ${entry.code}</title>
          <style>
            body { font-family: Arial, sans-serif; padding: 20px; color: #111827; background: #ffffff; }
            .box { border: 1px solid #d1d5db; padding: 16px; border-radius: 10px; max-width: 380px; }
            .brand { display: flex; align-items: center; gap: 12px; padding-bottom: 12px; margin-bottom: 12px; border-bottom: 1px dashed #cbd5e1; }
            .brand-name { margin: 0; font-size: 19px; font-weight: 800; color: #0f172a; letter-spacing: 0.4px; }
            .brand-sub { margin: 2px 0 0; font-size: 12px; color: #475569; }
            p { margin: 7px 0; font-size: 14px; }
            .foot { margin-top: 14px; padding-top: 10px; border-top: 1px dashed #cbd5e1; font-size: 12px; color: #64748b; text-align: center; }
          </style>
        </head>
        <body>
          <div class="box">
            <div class="brand">
              ${logoMarkup}
              <div>
                <h2 class="brand-name">${STORE_NAME}</h2>
                <p class="brand-sub">${subLabel}</p>
              </div>
            </div>
            <p><strong>Date:</strong> ${entry.date}</p>
            <p><strong>Item / Code:</strong> ${entry.code}</p>
            <p><strong>Type:</strong> ${entry.entry_type}</p>
            <p><strong>Quantity:</strong> ${entry.qty}</p>
            <p><strong>Amount:</strong> Rs. ${Number(entry.amount).toLocaleString()}</p>
            <p><strong>Notes:</strong> ${entry.notes || '-'}</p>
            <div class="foot">Thank you for shopping with ${STORE_NAME}</div>
          </div>
          <script>window.onload = () => window.print();</script>
        </body>
      </html>
    `);
    win.document.close();
  };

  const normalizedQuery = searchTerm.trim().toLowerCase();
  const lowStockItems = filteredItems.filter(i => Number(i.stock) <= 2 && (Number(i.purchase_qty) > 0 || Number(i.sale_qty) > 0));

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

      {lowStockItems.length > 0 && (
        <div style={{ background: '#451a03', border: '1px solid #f59e0b', color: '#fde68a', padding: '10px 14px', borderRadius: '8px', marginBottom: '14px', fontSize: '12px' }}>
          ⚠️ <strong>Low Stock Alert ({currentSubCat}):</strong> {lowStockItems.map(i => `${i.code} (${i.stock} left)`).join(', ')}
        </div>
      )}

      {businessTab === 'Bird Business' && (
        <div style={{ display: 'flex', flexDirection: isMobile ? 'column' : 'row', gap: '10px', marginBottom: '16px' }}>
          <button
            onClick={() => setBirdSubTab('stock')}
            className={`tab-btn ${birdSubTab === 'stock' ? 'active' : ''}`}
            style={{ background: birdSubTab === 'stock' ? '#38bdf8' : '#1f2937', color: birdSubTab === 'stock' ? '#030712' : '#fff', width: isMobile ? '100%' : 'auto' }}
          >
            📦 Bird Stock & Purchase/Sale
          </button>
          <button
            onClick={() => setBirdSubTab('breeding')}
            className={`tab-btn ${birdSubTab === 'breeding' ? 'active' : ''}`}
            style={{ background: birdSubTab === 'breeding' ? '#facc15' : '#1f2937', color: birdSubTab === 'breeding' ? '#030712' : '#fff', width: isMobile ? '100%' : 'auto' }}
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
                style={{ background: bizSubView === 'stock' ? '#34d399' : '#1f2937', color: bizSubView === 'stock' ? '#030712' : '#fff', fontSize: '12px', flex: isMobile ? '1 1 calc(50% - 4px)' : '0 0 auto' }}
              >
                📋 Master Sheet ({currentSubCat})
              </button>
              <button
                onClick={() => setBizSubView('entries')}
                className="tab-btn"
                style={{ background: bizSubView === 'entries' ? '#34d399' : '#1f2937', color: bizSubView === 'entries' ? '#030712' : '#fff', fontSize: '12px', flex: isMobile ? '1 1 calc(50% - 4px)' : '0 0 auto' }}
              >
                📝 Entries Log ({displayedEntries.length})
              </button>
            </div>
            <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
              <input ref={fileInputRef} type="file" accept=".csv,text/csv" onChange={handleCSVFileSelect} style={{ display: 'none' }} />
              <button
                type="button"
                disabled={isImporting}
                onClick={() => fileInputRef.current?.click()}
                className="btn-primary"
                style={{ background: '#1f2937', color: '#38bdf8', border: '1px solid #38bdf8', fontSize: '12px', padding: '8px 12px', flex: isMobile ? '1 1 calc(50% - 4px)' : '0 0 auto' }}
              >
                {isImporting ? 'Importing...' : '📤 Import CSV'}
              </button>
              <button
                onClick={() => setIsSharedModalOpen(true)}
                className="btn-primary"
                style={{ background: '#f59e0b', color: '#030712', fontSize: '12px', padding: '8px 12px', flex: isMobile ? '1 1 calc(50% - 4px)' : '0 0 auto' }}
              >
                + Shared Expense
              </button>
              <button
                onClick={openNewEntryModal}
                className="btn-primary"
                style={{ fontSize: '12px', padding: '8px 14px', flex: isMobile ? '1 1 100%' : '0 0 auto' }}
              >
                + Add Entry ({currentSubCat})
              </button>
            </div>
          </div>

          <div style={{ display: 'flex', flexDirection: isMobile ? 'column' : 'row', gap: '10px', marginBottom: '16px', background: '#111827', padding: '10px 14px', borderRadius: '8px' }}>
            <input
              type="text"
              value={searchTerm}
              onChange={e => setSearchTerm(e.target.value)}
              placeholder="🔎 Search code / ring / notes..."
              className="form-control"
              style={{ flex: '1 1 200px', maxWidth: isMobile ? '100%' : '280px' }}
            />
            {bizSubView === 'entries' && (
              <select value={entryTypeFilter} onChange={e => setEntryTypeFilter(e.target.value)} className="form-control" style={{ maxWidth: isMobile ? '100%' : '200px' }}>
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
                      {filteredItems.length === 0 ? `No items added in ${currentSubCat} yet.` : 'Is search ke mutabiq koi item nahi mila.'}
                    </p>
                    <button type="button" onClick={openNewEntryModal} className="btn-primary" style={{ fontSize: '12px' }}>+ Add Entry ({currentSubCat})</button>
                  </div>
                ) : (
                  displayedItems.map((item, idx) => (
                    <div key={item.code} className="card" style={{ textAlign: 'left', background: idx % 2 === 0 ? '#030712' : '#0b0f19', padding: '14px' }}>
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '8px', marginBottom: '10px', borderBottom: '1px solid #1f2937', paddingBottom: '8px' }}>
                        <span style={{ fontWeight: 'bold', color: '#38bdf8', cursor: 'pointer', textDecoration: 'underline', fontSize: '14px' }} onClick={() => { setViewingItem(item); setIsViewModalOpen(true); }}>
                          {item.code} 🔍
                        </span>
                        <span style={{ fontWeight: 'bold', color: Number(item.stock) <= 2 ? '#f59e0b' : '#34d399', fontSize: '13px' }}>
                          Stock Qty: {item.stock} {Number(item.stock) <= 2 ? '⚠️' : ''}
                        </span>
                      </div>
                      <div style={{ display: 'flex', flexDirection: 'column', gap: '6px', fontSize: '12px' }}>
                        <div><span style={{ color: '#9ca3af' }}>Purchase: </span><strong>{item.purchase_date} (Rs. {Number(item.purchase_price).toLocaleString()})</strong></div>
                        <div><span style={{ color: '#9ca3af' }}>Sale: </span><strong>{item.sale_date !== '-' ? `${item.sale_date} (Rs. {Number(item.sale_price).toLocaleString()})` : 'Not Sold Yet'}</strong></div>
                        <div style={{ display: 'flex', justifyContent: 'space-between', marginTop: '4px', paddingTop: '8px', borderTop: '1px solid #1f2937' }}>
                          <div><span style={{ color: '#9ca3af' }}>Cost: </span><strong>{item.purchase_amount.toLocaleString()}</strong></div>
                          <div><span style={{ color: '#9ca3af' }}>Profit: </span><strong style={{ color: item.net_profit >= 0 ? '#34d399' : '#f87171' }}>{Math.round(item.net_profit).toLocaleString()}</strong></div>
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
                      <tr><td colSpan="7" style={{ padding: '30px', textAlign: 'center', color: '#9ca3af' }}>{filteredItems.length === 0 ? `No items added in ${currentSubCat} yet.` : 'No matching items found.'}</td></tr>
                    ) : (
                      displayedItems.map((item, idx) => (
                        <tr key={item.code} style={{ borderBottom: '1px solid #1f2937', background: idx % 2 === 0 ? '#030712' : '#0b0f19' }}>
                          <td style={{ padding: '10px 12px', textAlign: 'left', fontWeight: 'bold', color: '#38bdf8', borderRight: '1px solid #1f2937', cursor: 'pointer', textDecoration: 'underline', whiteSpace: 'nowrap' }} onClick={() => { setViewingItem(item); setIsViewModalOpen(true); }}>{item.code} 🔍</td>
                          <td style={{ padding: '10px 12px', borderRight: '1px solid #1f2937', fontSize: '12px', whiteSpace: 'nowrap' }}>{item.purchase_date} (Rs. {Number(item.purchase_price).toLocaleString()})</td>
                          <td style={{ padding: '10px 12px', borderRight: '1px solid #1f2937', fontSize: '12px', whiteSpace: 'nowrap' }}>{item.sale_date !== '-' ? `${item.sale_date} (Rs. {Number(item.sale_price).toLocaleString()})` : 'Not Sold Yet'}</td>
                          <td style={{ padding: '10px 12px', fontWeight: 'bold', color: Number(item.stock) <= 2 ? '#f59e0b' : '#34d399', borderRight: '1px solid #1f2937', whiteSpace: 'nowrap' }}>{item.stock} {Number(item.stock) <= 2 ? '⚠️' : ''}</td>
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
            <div className="card" style={{ overflowX: 'auto', WebkitOverflowScrolling: 'touch', padding: 0 }}>
              <table style={{ width: '100%', minWidth: '640px', borderCollapse: 'collapse', textAlign: 'left', fontSize: '13px' }}>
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
                    <tr><td colSpan="6" style={{ padding: '28px', textAlign: 'center', color: '#9ca3af' }}>No entries found.</td></tr>
                  ) : (
                    displayedEntries.map(e => (
                      <tr key={e.id} style={{ borderBottom: '1px solid #1f2937' }}>
                        <td style={{ padding: '12px', whiteSpace: 'nowrap' }}>{e.date}</td>
                        <td style={{ padding: '12px', fontWeight: 'bold', color: '#38bdf8', whiteSpace: 'nowrap' }}>{e.code}</td>
                        <td style={{ padding: '12px', color: e.entry_type === 'PURCHASE' ? '#38bdf8' : '#34d399', fontWeight: 'bold', whiteSpace: 'nowrap' }}>{e.entry_type}</td>
                        <td style={{ padding: '12px', whiteSpace: 'nowrap' }}>{e.qty}</td>
                        <td style={{ padding: '12px', whiteSpace: 'nowrap' }}>{Number(e.amount).toLocaleString()}</td>
                        <td style={{ padding: '12px', display: 'flex', gap: '6px', flexWrap: 'wrap' }}>
                          <button onClick={() => setInspectedEntry(e)} style={{ background: '#38bdf8', color: '#030712', border: 'none', padding: '5px 8px', borderRadius: '4px', cursor: 'pointer', fontWeight: 'bold', fontSize: '11px' }}>🔍 View</button>
                          <button onClick={() => printEntryReceipt(e)} style={{ background: '#a78bfa', color: '#030712', border: 'none', padding: '5px 8px', borderRadius: '4px', cursor: 'pointer', fontWeight: 'bold', fontSize: '11px' }}>🧾 Receipt</button>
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
                          <button onClick={() => handleDeleteEntry(e.id)} style={{ background: '#f87171', color: '#030712', border: 'none', padding: '5px 8px', borderRadius: '4px', cursor: 'pointer', fontWeight: 'bold', fontSize: '11px' }}>🗑️</button>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          )}
        </div>
      ) : (
        <div>
          <div style={{ display: 'flex', flexDirection: isMobile ? 'column' : 'row', justifyContent: 'space-between', alignItems: isMobile ? 'stretch' : 'center', gap: '10px', marginBottom: '16px' }}>
            <h3 style={{ margin: 0, fontSize: '16px', color: '#facc15' }}>🧬 Bird Breeding Pairs & Clutch Records</h3>
            <button onClick={() => setIsPairModalOpen(true)} className="btn-primary" style={{ background: '#facc15', color: '#030712', width: isMobile ? '100%' : 'auto' }}>+ Add Breeding Pair</button>
          </div>
          {birdPairs.length === 0 ? (
            <div className="card" style={{ textAlign: 'center', padding: '28px 16px' }}>
              <p style={{ margin: '0 0 12px 0', color: '#9ca3af', fontSize: '13px' }}>Abhi koi breeding pair add nahi hua.</p>
              <button type="button" onClick={() => setIsPairModalOpen(true)} className="btn-primary" style={{ background: '#facc15', color: '#030712', fontSize: '12px' }}>+ Add Breeding Pair</button>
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
                    <div style={{ display: 'flex', flexDirection: isMobile ? 'column' : 'row', justifyContent: 'space-between', alignItems: isMobile ? 'stretch' : 'center', gap: '8px', marginBottom: '10px' }}>
                      <div style={{ display: 'flex', alignItems: 'center', flexWrap: 'wrap', gap: '8px' }}>
                        <span className="badge" style={{ background: '#facc15', color: '#030712', fontWeight: 'bold', marginLeft: 0 }}>Cage #{pair.cage_no} ({pair.mutation})</span>
                        <span style={{ fontSize: '11px', fontWeight: 'bold', padding: '3px 8px', borderRadius: '999px', background: hatchRatePct >= 50 ? 'rgba(52, 211, 153, 0.16)' : 'rgba(250, 204, 21, 0.16)', color: hatchRatePct >= 50 ? '#34d399' : '#facc15' }}>Hatch Rate: {hatchRatePct}%</span>
                        <span style={{ fontSize: '11px', fontWeight: 'bold', padding: '3px 8px', borderRadius: '999px', background: 'rgba(56, 189, 248, 0.16)', color: '#38bdf8' }}>Fertility: {fertilityPct}%</span>
                      </div>
                      <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
                        <button type="button" onClick={() => { setSelectedPairForClutch(pair); setIsClutchModalOpen(true); }} style={{ background: '#34d399', border: 'none', padding: '6px 10px', borderRadius: '4px', cursor: 'pointer', fontWeight: 'bold', fontSize: '12px', color: '#030712' }}>+ Add Egg / Clutch</button>
                        <button type="button" onClick={() => (onRequestDeletePair ? onRequestDeletePair(pair) : fetch(`${API_URL}/api/bird-breeding/pairs/${pair.id}`, { method: 'DELETE' }).then(fetchData))} style={{ background: '#f87171', border: 'none', padding: '6px 10px', borderRadius: '4px', cursor: 'pointer', color: '#030712', fontWeight: 'bold', fontSize: '12px' }}>🗑️</button>
                      </div>
                    </div>
                    <div className="grid-2" style={{ gridTemplateColumns: isMobile ? '1fr' : 'repeat(2, minmax(0, 1fr))', gap: '10px', marginBottom: '12px', fontSize: '13px' }}>
                      <div style={{ background: '#030712', padding: '8px', borderRadius: '6px' }}>
                        <strong style={{ color: '#38bdf8' }}>Male Code:</strong> {pair.male_code}
                        <div style={{ fontSize: '11px', color: '#9ca3af', marginTop: '2px' }}>Pur: {maleStock ? maleStock.purchase_date : 'N/A'} | Rs. {maleStock ? Number(maleStock.purchase_price).toLocaleString() : '0'}</div>
                      </div>
                      <div style={{ background: '#030712', padding: '8px', borderRadius: '6px' }}>
                        <strong style={{ color: '#ec4899' }}>Female Code:</strong> {pair.female_code}
                        <div style={{ fontSize: '11px', color: '#9ca3af', marginTop: '2px' }}>Pur: {femaleStock ? femaleStock.purchase_date : 'N/A'} | Rs. {femaleStock ? Number(femaleStock.purchase_price).toLocaleString() : '0'}</div>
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
                                  <button type="button" onClick={() => (onRequestDeleteClutch ? onRequestDeleteClutch(c) : fetch(`${API_URL}/api/bird-breeding/clutches/${c.id}`, { method: 'DELETE' }).then(fetchData))} style={{ background: '#f87171', border: 'none', padding: '2px 6px', borderRadius: '3px', cursor: 'pointer', color: '#030712', fontSize: '10px' }}>🗑️</button>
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
              <button type="button" onClick={() => setInspectedEntry(null)} style={{ background: 'none', border: 'none', color: '#9ca3af', cursor: 'pointer', fontSize: '18px' }}>✕</button>
            </div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '8px', fontSize: '13px', color: '#d1d5db' }}>
              <div><strong style={{ color: '#9ca3af' }}>Date:</strong> {inspectedEntry.date}</div>
              <div><strong style={{ color: '#9ca3af' }}>Category:</strong> {inspectedEntry.sub_category || inspectedEntry.business_type}</div>
              <div><strong style={{ color: '#9ca3af' }}>Type:</strong> {inspectedEntry.entry_type}</div>
              <div><strong style={{ color: '#9ca3af' }}>Quantity:</strong> {inspectedEntry.qty}</div>
              <div><strong style={{ color: '#9ca3af' }}>Amount:</strong> Rs. {Number(inspectedEntry.amount).toLocaleString()}</div>
              <div><strong style={{ color: '#9ca3af' }}>Notes:</strong> {inspectedEntry.notes || 'None'}</div>
            </div>
            <div style={{ display: 'flex', gap: '8px', marginTop: '16px' }}>
              <button type="button" onClick={() => printEntryReceipt(inspectedEntry)} className="btn-primary" style={{ flex: 1, background: '#a78bfa', color: '#030712' }}>🧾 Print Receipt</button>
              <button type="button" onClick={() => setInspectedEntry(null)} className="btn-primary" style={{ flex: 1, background: '#374151' }}>Close</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
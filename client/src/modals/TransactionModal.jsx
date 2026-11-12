export default function TransactionModal({ isOpen, onClose, editingTransaction, formData, setFormData, accounts, expenseCategories, incomeCategories, onSubmit }) {
  if (!isOpen) return null;
  return (
    <div className="modal-overlay">
      <div className="modal-content">
        <h3 style={{ marginTop: 0 }}>{editingTransaction ? 'Edit Transaction' : 'New Transaction'}</h3>
        <form onSubmit={onSubmit}>
          <div className="grid-2">
            <div className="form-group"><label>Type</label>
              <select value={formData.type} onChange={e => setFormData({ ...formData, type: e.target.value })} className="form-control">
                <option value="EXPENSE">Expense (-)</option>
                <option value="INCOME">Income (+)</option>
              </select>
            </div>
            <div className="form-group"><label>Date</label><input type="date" required value={formData.date} onChange={e => setFormData({ ...formData, date: e.target.value })} className="form-control" /></div>
          </div>
          <div className="grid-2">
            <div className="form-group"><label>Category</label>
              <select value={formData.category} onChange={e => setFormData({ ...formData, category: e.target.value })} className="form-control">
                {(formData.type === 'EXPENSE' ? expenseCategories : incomeCategories).map(c => <option key={c} value={c}>{c}</option>)}
              </select>
            </div>
            <div className="form-group"><label>Account</label>
              <select value={formData.account_id} onChange={e => setFormData({ ...formData, account_id: e.target.value })} className="form-control">
                {accounts.map(acc => <option key={acc.id} value={acc.id}>{acc.name}</option>)}
              </select>
            </div>
          </div>
          <div className="form-group"><label>Amount</label><input type="number" required value={formData.amount} onChange={e => setFormData({ ...formData, amount: e.target.value })} className="form-control" /></div>
          <div className="form-group"><label>Description</label><input type="text" value={formData.description} onChange={e => setFormData({ ...formData, description: e.target.value })} className="form-control" /></div>
          <div style={{ display: 'flex', gap: '10px', marginTop: '16px' }}>
            <button type="button" onClick={onClose} className="btn-primary" style={{ background: '#374151', flex: 1 }}>Cancel</button>
            <button type="submit" className="btn-primary" style={{ flex: 1 }}>{editingTransaction ? 'Update' : 'Save'}</button>
          </div>
        </form>
      </div>
    </div>
  );
}
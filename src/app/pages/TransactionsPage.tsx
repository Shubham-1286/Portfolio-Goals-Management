import React, { useState, useRef, useEffect } from 'react';
import { useAppContext, Transaction } from '../context/AppContext';
import { Plus, X, Search, ChevronDown, TrendingUp, TrendingDown, Filter } from 'lucide-react';

const fmt = (v: number | undefined) => {
  if (v === undefined || v === null) return '$0.00';
  return v.toLocaleString('en-US', { style: 'currency', currency: 'USD', minimumFractionDigits: 2 });
};

function AssetSearch({ value, onChange }: { value: string; onChange: (id: string, ticker: string) => void }) {
  const { assets } = useAppContext();
  const [query, setQuery] = useState('');
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  const selected = assets.find(a => a.id === value);

  useEffect(() => {
    const handler = (e: MouseEvent) => { if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false); };
    document.addEventListener('mousedown', handler);
    return () => document.removeEventListener('mousedown', handler);
  }, []);

  const filtered = assets.filter(a =>
    a.ticker.toLowerCase().includes(query.toLowerCase()) || a.name.toLowerCase().includes(query.toLowerCase())
  );

  return (
    <div className="relative" ref={ref}>
      <div
        className="w-full flex items-center gap-2 px-4 py-2.5 border border-slate-200 rounded-lg cursor-pointer hover:border-blue-400 transition-colors bg-white text-sm"
        onClick={() => { setOpen(true); setQuery(''); }}
      >
        {selected ? (
          <>
            <span className="text-slate-900" style={{ fontWeight: 600 }}>{selected.ticker}</span>
            <span className="text-slate-400 truncate">{selected.name}</span>
          </>
        ) : (
          <span className="text-slate-400 flex items-center gap-2"><Search className="w-4 h-4" /> Search stocks...</span>
        )}
        <ChevronDown className="w-4 h-4 text-slate-400 ml-auto flex-shrink-0" />
      </div>
      {open && (
        <div className="absolute top-full left-0 right-0 mt-1 bg-white border border-slate-200 rounded-xl shadow-lg z-50 max-h-56 overflow-y-auto">
          <div className="p-2 border-b border-slate-100 sticky top-0 bg-white">
            <div className="flex items-center gap-2 px-2 py-1.5 bg-slate-50 rounded-lg">
              <Search className="w-3.5 h-3.5 text-slate-400" />
              <input
                autoFocus
                value={query}
                onChange={e => setQuery(e.target.value)}
                placeholder="Type ticker or name..."
                className="flex-1 bg-transparent outline-none text-sm text-slate-700 placeholder-slate-400"
              />
            </div>
          </div>
          {filtered.map(a => (
            <button
              key={a.id}
              type="button"
              className="w-full flex items-center justify-between px-4 py-2.5 hover:bg-blue-50 transition-colors text-left"
              onClick={() => { onChange(a.id, a.ticker); setOpen(false); }}
            >
              <div>
                <span className="text-slate-900 text-sm" style={{ fontWeight: 600 }}>{a.ticker}</span>
                <span className="text-slate-400 text-sm ml-2">{a.name}</span>
              </div>
              <span className="text-slate-500 text-sm">{fmt(a.currentPrice)}</span>
            </button>
          ))}
          {filtered.length === 0 && <p className="text-slate-400 text-sm text-center py-4">No results found</p>}
        </div>
      )}
    </div>
  );
}

export function TransactionsPage() {
  const { portfolios, assets, transactions, addTransaction, loading, error: apiError } = useAppContext();
  const [showForm, setShowForm] = useState(false);
  const [filterPortfolio, setFilterPortfolio] = useState('all');
  const [filterType, setFilterType] = useState<'all' | 'buy' | 'sell'>('all');
  const [form, setForm] = useState({
    portfolioId: portfolios[0]?.id || '',
    assetId: '',
    type: 'buy' as 'buy' | 'sell',
    quantity: '',
    price: '',
    date: new Date().toISOString().split('T')[0],
    notes: '',
  });
  const [formError, setFormError] = useState('');

  useEffect(() => {
    if (!form.portfolioId && portfolios.length > 0) {
      setForm(prev => ({ ...prev, portfolioId: portfolios[0].id }));
    }
  }, [portfolios, form.portfolioId]);

  const getPortfolio = (id: string) => portfolios.find(p => p.id === id);
  const getAsset = (id: string) => assets.find(a => a.id === id);

  const filtered = transactions
    .filter(t => filterPortfolio === 'all' || t.portfolioId === filterPortfolio)
    .filter(t => filterType === 'all' || t.type === filterType)
    .sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError('');
    const portfolioId = form.portfolioId.trim();
    const assetId = form.assetId.trim();
    const quantityValue = form.quantity.trim();
    const priceValue = form.price.trim();
    const dateValue = form.date.trim();

    if (!portfolioId || !assetId || !quantityValue || !priceValue || !dateValue) {
      setFormError('Please fill in all required fields.');
      return;
    }

    const quantity = parseFloat(quantityValue);
    const price = parseFloat(priceValue);

    if (!Number.isFinite(quantity) || !Number.isFinite(price)) {
      setFormError('Quantity and price must be valid numbers.');
      return;
    }

    try {
      await addTransaction({
        portfolioId,
        assetId,
        type: form.type,
        quantity,
        price,
        date: dateValue,
        notes: form.notes || undefined,
      });
      setForm({
        portfolioId: portfolios[0]?.id || '',
        assetId: '',
        type: 'buy',
        quantity: '',
        price: '',
        date: new Date().toISOString().split('T')[0],
        notes: '',
      });
      setShowForm(false);
    } catch (error) {
      setFormError(error instanceof Error ? error.message : 'Failed to record transaction');
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-[400px]">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto mb-4"></div>
          <p className="text-slate-600">Loading your transactions...</p>
        </div>
      </div>
    );
  }

  if (apiError) {
    return (
      <div className="flex items-center justify-center min-h-[400px]">
        <div className="text-center">
          <div className="text-red-500 mb-4">
            <X className="w-12 h-12 mx-auto" />
          </div>
          <h2 className="text-xl font-semibold text-slate-900 mb-2">Failed to load transactions</h2>
          <p className="text-slate-600 mb-4">{apiError}</p>
          <button
            onClick={() => window.location.reload()}
            className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors"
          >
            Try Again
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-8">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl text-slate-900" style={{ fontWeight: 700 }}>Transactions</h1>
          <p className="text-slate-500 text-sm mt-1">Record and view all your investment trades</p>
        </div>
        <button
          onClick={() => setShowForm(true)}
          className="flex items-center gap-2 px-4 py-2.5 bg-blue-600 hover:bg-blue-700 text-white rounded-lg text-sm transition-colors shadow-sm"
          style={{ fontWeight: 600 }}
        >
          <Plus className="w-4 h-4" /> New Transaction
        </button>
      </div>

      {/* Filters */}
      <div className="flex items-center gap-3 flex-wrap">
        <div className="flex items-center gap-2 text-slate-500 text-sm">
          <Filter className="w-4 h-4" />
          <span style={{ fontWeight: 500 }}>Filter:</span>
        </div>
        <select
          value={filterPortfolio}
          onChange={e => setFilterPortfolio(e.target.value)}
          className="px-3 py-2 border border-slate-200 rounded-lg text-sm text-slate-700 bg-white focus:outline-none focus:ring-2 focus:ring-blue-500"
        >
          <option value="all">All Portfolios</option>
          {portfolios.map(p => <option key={p.id} value={p.id}>{p.name}</option>)}
        </select>
        <div className="flex rounded-lg border border-slate-200 overflow-hidden bg-white">
          {(['all', 'buy', 'sell'] as const).map(t => (
            <button
              key={t}
              onClick={() => setFilterType(t)}
              className={`px-4 py-2 text-sm capitalize transition-colors ${filterType === t ? 'bg-blue-600 text-white' : 'text-slate-500 hover:bg-slate-50'}`}
              style={{ fontWeight: filterType === t ? 600 : 400 }}
            >
              {t === 'all' ? 'All' : t.charAt(0).toUpperCase() + t.slice(1)}
            </button>
          ))}
        </div>
        <span className="text-slate-400 text-sm ml-auto">{filtered.length} transactions</span>
      </div>

      {/* Table */}
      <div className="bg-white rounded-2xl border border-slate-100 shadow-sm overflow-hidden">
        {filtered.length === 0 ? (
          <div className="text-center py-16">
            <p className="text-slate-400 text-sm">No transactions found.</p>
            <button onClick={() => setShowForm(true)} className="mt-2 text-blue-600 text-sm hover:underline">Add your first transaction</button>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead>
                <tr className="border-b border-slate-100 bg-slate-50/50">
                  <th className="text-left px-5 py-3.5 text-xs text-slate-400 uppercase tracking-wide" style={{ fontWeight: 600 }}>Date</th>
                  <th className="text-left px-5 py-3.5 text-xs text-slate-400 uppercase tracking-wide" style={{ fontWeight: 600 }}>Portfolio</th>
                  <th className="text-left px-5 py-3.5 text-xs text-slate-400 uppercase tracking-wide" style={{ fontWeight: 600 }}>Asset</th>
                  <th className="text-left px-5 py-3.5 text-xs text-slate-400 uppercase tracking-wide" style={{ fontWeight: 600 }}>Type</th>
                  <th className="text-right px-5 py-3.5 text-xs text-slate-400 uppercase tracking-wide" style={{ fontWeight: 600 }}>Qty</th>
                  <th className="text-right px-5 py-3.5 text-xs text-slate-400 uppercase tracking-wide" style={{ fontWeight: 600 }}>Price</th>
                  <th className="text-right px-5 py-3.5 text-xs text-slate-400 uppercase tracking-wide" style={{ fontWeight: 600 }}>Total Value</th>
                  <th className="text-right px-5 py-3.5 text-xs text-slate-400 uppercase tracking-wide" style={{ fontWeight: 600 }}>Cost Basis</th>
                  <th className="text-right px-5 py-3.5 text-xs text-slate-400 uppercase tracking-wide" style={{ fontWeight: 600 }}>Gain/Loss</th>
                  <th className="text-left px-5 py-3.5 text-xs text-slate-400 uppercase tracking-wide" style={{ fontWeight: 600 }}>Notes</th>
                </tr>
              </thead>
              <tbody>
                {filtered.map((tx, i) => {
                  const port = getPortfolio(tx.portfolioId);
                  const asset = getAsset(tx.assetId);
                  if (!asset) return null;
                  return (
                    <tr key={tx.id} className={`border-b border-slate-50 hover:bg-slate-50/50 transition-colors ${i === filtered.length - 1 ? 'border-b-0' : ''}`}>
                      <td className="px-5 py-3.5 text-slate-600 text-sm">
                        {new Date(tx.date).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })}
                      </td>
                      <td className="px-5 py-3.5">
                        <div className="flex items-center gap-2">
                          <div className="w-2 h-2 rounded-full flex-shrink-0" style={{ backgroundColor: port?.color || '#94a3b8' }} />
                          <span className="text-slate-700 text-sm" style={{ fontWeight: 500 }}>{port?.name || '—'}</span>
                        </div>
                      </td>
                      <td className="px-5 py-3.5">
                        <p className="text-slate-900 text-sm" style={{ fontWeight: 600 }}>{asset.ticker}</p>
                        <p className="text-slate-400 text-xs">{asset.name.split(' ').slice(0, 2).join(' ')}</p>
                      </td>
                      <td className="px-5 py-3.5">
                        <span className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs ${tx.type === 'buy' ? 'bg-emerald-50 text-emerald-700' : 'bg-red-50 text-red-600'}`} style={{ fontWeight: 600 }}>
                          {tx.type === 'buy' ? <TrendingUp className="w-3 h-3" /> : <TrendingDown className="w-3 h-3" />}
                          {tx.type.toUpperCase()}
                        </span>
                      </td>
                      <td className="px-5 py-3.5 text-slate-700 text-sm text-right">{tx.quantity}</td>
                      <td className="px-5 py-3.5 text-slate-700 text-sm text-right">{fmt(tx.price)}</td>
                      <td className="px-5 py-3.5 text-slate-900 text-sm text-right" style={{ fontWeight: 600 }}>{fmt(tx.quantity * tx.price)}</td>
                      <td className="px-5 py-3.5 text-slate-700 text-sm text-right">{tx.type === 'sell' && tx.costBasis !== undefined ? fmt(tx.costBasis) : '—'}</td>
                      <td className="px-5 py-3.5 text-slate-700 text-sm text-right">
                        {tx.type === 'sell' && tx.gainLoss !== undefined ? (
                          <span className={tx.gainLoss >= 0 ? 'text-emerald-600' : 'text-red-600'}>
                            {fmt(tx.gainLoss)}
                          </span>
                        ) : '—'}
                      </td>
                      <td className="px-5 py-3.5 text-slate-400 text-xs max-w-[120px] truncate">{tx.notes || '—'}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Add Transaction Modal */}
      {showForm && (
        <div className="fixed inset-0 bg-black/50 backdrop-blur-sm z-50 flex items-center justify-center p-4" onClick={() => setShowForm(false)}>
          <div className="bg-white rounded-2xl shadow-2xl w-full max-w-lg max-h-[90vh] overflow-hidden" onClick={e => e.stopPropagation()}>
            <div className="flex items-center justify-between px-6 py-5 border-b border-slate-100">
              <h3 className="text-slate-900 text-lg" style={{ fontWeight: 700 }}>Record Transaction</h3>
              <button onClick={() => setShowForm(false)} className="w-8 h-8 rounded-lg flex items-center justify-center hover:bg-slate-100 transition-colors text-slate-400">
                <X className="w-4 h-4" />
              </button>
            </div>
            <form onSubmit={handleSubmit} className="p-6 space-y-5 overflow-y-auto" style={{ maxHeight: 'calc(90vh - 120px)' }}>
              {formError && <div className="p-3 bg-red-50 border border-red-100 rounded-lg text-red-600 text-sm">{formError}</div>}

              {/* Buy / Sell Toggle */}
              <div>
                <label className="block text-sm text-slate-700 mb-2" style={{ fontWeight: 500 }}>Transaction Type</label>
                <div className="flex rounded-xl border border-slate-200 overflow-hidden bg-slate-50 p-1 gap-1">
                  {(['buy', 'sell'] as const).map(t => (
                    <button
                      key={t}
                      type="button"
                      onClick={() => setForm(p => ({ ...p, type: t }))}
                      className={`flex-1 flex items-center justify-center gap-2 py-2.5 rounded-lg text-sm transition-all ${
                        form.type === t
                          ? t === 'buy' ? 'bg-emerald-600 text-white shadow-sm' : 'bg-red-500 text-white shadow-sm'
                          : 'text-slate-500 hover:text-slate-700'
                      }`}
                      style={{ fontWeight: 600 }}
                    >
                      {t === 'buy' ? <TrendingUp className="w-4 h-4" /> : <TrendingDown className="w-4 h-4" />}
                      {t.toUpperCase()}
                    </button>
                  ))}
                </div>
              </div>

              {/* Portfolio */}
              <div>
                <label className="block text-sm text-slate-700 mb-1.5" style={{ fontWeight: 500 }}>Portfolio *</label>
                <select
                  value={form.portfolioId}
                  onChange={e => setForm(p => ({ ...p, portfolioId: e.target.value }))}
                  className="w-full px-4 py-2.5 border border-slate-200 rounded-lg text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-500 text-sm bg-white"
                >
                  {portfolios.map(p => <option key={p.id} value={p.id}>{p.name}</option>)}
                </select>
              </div>

              {/* Asset Search */}
              <div>
                <label className="block text-sm text-slate-700 mb-1.5" style={{ fontWeight: 500 }}>Stock / Asset *</label>
                <AssetSearch value={form.assetId} onChange={(id) => setForm(p => ({ ...p, assetId: id }))} />
              </div>

              {/* Quantity & Price */}
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm text-slate-700 mb-1.5" style={{ fontWeight: 500 }}>Quantity *</label>
                  <input
                    type="number"
                    min="0.001"
                    step="any"
                    value={form.quantity}
                    onChange={e => setForm(p => ({ ...p, quantity: e.target.value }))}
                    placeholder="e.g. 10"
                    className="w-full px-4 py-2.5 border border-slate-200 rounded-lg text-slate-900 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-500 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-sm text-slate-700 mb-1.5" style={{ fontWeight: 500 }}>Execution Price *</label>
                  <div className="relative">
                    <span className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 text-sm">$</span>
                    <input
                      type="number"
                      min="0"
                      step="any"
                      value={form.price}
                      onChange={e => setForm(p => ({ ...p, price: e.target.value }))}
                      placeholder="0.00"
                      className="w-full pl-7 pr-4 py-2.5 border border-slate-200 rounded-lg text-slate-900 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-500 text-sm"
                    />
                  </div>
                </div>
              </div>

              {/* Date */}
              <div>
                <label className="block text-sm text-slate-700 mb-1.5" style={{ fontWeight: 500 }}>Transaction Date *</label>
                <input
                  type="date"
                  value={form.date}
                  onChange={e => setForm(p => ({ ...p, date: e.target.value }))}
                  className="w-full px-4 py-2.5 border border-slate-200 rounded-lg text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-500 text-sm"
                />
              </div>

              {/* Total preview */}
              {form.quantity && form.price && (
                <div className="bg-slate-50 rounded-xl p-3 flex items-center justify-between">
                  <span className="text-slate-500 text-sm">Total Value</span>
                  <span className="text-slate-900 text-sm" style={{ fontWeight: 700 }}>
                    {fmt(parseFloat(form.quantity) * parseFloat(form.price))}
                  </span>
                </div>
              )}

              {/* Notes */}
              <div>
                <label className="block text-sm text-slate-700 mb-1.5" style={{ fontWeight: 500 }}>Notes (optional)</label>
                <input
                  type="text"
                  value={form.notes}
                  onChange={e => setForm(p => ({ ...p, notes: e.target.value }))}
                  placeholder="e.g. Quarterly rebalance"
                  className="w-full px-4 py-2.5 border border-slate-200 rounded-lg text-slate-900 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-500 text-sm"
                />
              </div>

              <div className="flex gap-3 pt-2">
                <button type="button" onClick={() => setShowForm(false)} className="flex-1 py-2.5 border border-slate-200 rounded-lg text-slate-600 hover:bg-slate-50 text-sm transition-colors" style={{ fontWeight: 500 }}>
                  Cancel
                </button>
                <button
                  type="submit"
                  className={`flex-1 py-2.5 text-white rounded-lg text-sm transition-colors ${form.type === 'buy' ? 'bg-emerald-600 hover:bg-emerald-700' : 'bg-red-500 hover:bg-red-600'}`}
                  style={{ fontWeight: 600 }}
                >
                  Record {form.type === 'buy' ? 'Buy' : 'Sell'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

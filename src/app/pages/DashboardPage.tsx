import React, { useState } from 'react';
import { Link } from 'react-router';
import { useAppContext } from '../context/AppContext';
import { Plus, TrendingUp, TrendingDown, Briefcase, ArrowRight, X, DollarSign, BarChart3, Layers } from 'lucide-react';

const PALETTE = ['#2563eb', '#059669', '#7c3aed', '#d97706', '#dc2626', '#0891b2', '#be185d', '#65a30d'];

const fmt = (v: number) => v.toLocaleString('en-US', { style: 'currency', currency: 'USD', minimumFractionDigits: 2 });
const fmtPct = (v: number) => `${v >= 0 ? '+' : ''}${v.toFixed(2)}%`;

export function DashboardPage() {
  const { portfolios, holdings, getPortfolioValue, getTotalValue, addPortfolio, loading, error } = useAppContext();
  const [showModal, setShowModal] = useState(false);
  const [form, setForm] = useState({ name: '', description: '', color: PALETTE[0] });

  const totalValue = getTotalValue();
  const totalCost = holdings.reduce((s, h) => s + h.costBasis, 0);
  const totalGain = totalValue - totalCost;
  const totalGainPct = totalCost > 0 ? (totalGain / totalCost) * 100 : 0;

  const handleAdd = (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.name.trim()) return;
    addPortfolio(form.name, form.description, form.color);
    setForm({ name: '', description: '', color: PALETTE[0] });
    setShowModal(false);
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-[400px]">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto mb-4"></div>
          <p className="text-slate-600">Loading your portfolios...</p>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="flex items-center justify-center min-h-[400px]">
        <div className="text-center">
          <div className="text-red-500 mb-4">
            <X className="w-12 h-12 mx-auto" />
          </div>
          <h2 className="text-xl font-semibold text-slate-900 mb-2">Failed to load data</h2>
          <p className="text-slate-600 mb-4">{error}</p>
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
          <h1 className="text-2xl text-slate-900" style={{ fontWeight: 700 }}>My Portfolios</h1>
          <p className="text-slate-500 text-sm mt-1">Track and manage all your investment accounts</p>
        </div>
        <button
          onClick={() => setShowModal(true)}
          className="flex items-center gap-2 px-4 py-2.5 bg-blue-600 hover:bg-blue-700 text-white rounded-lg text-sm transition-colors shadow-sm"
          style={{ fontWeight: 600 }}
        >
          <Plus className="w-4 h-4" /> New Portfolio
        </button>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
        <div className="bg-gradient-to-br from-blue-600 to-blue-700 rounded-2xl p-6 shadow-lg shadow-blue-600/20">
          <div className="flex items-center justify-between mb-4">
            <span className="text-blue-100 text-sm" style={{ fontWeight: 500 }}>Total Portfolio Value</span>
            <div className="w-9 h-9 rounded-lg bg-white/15 flex items-center justify-center">
              <DollarSign className="w-4.5 h-4.5 text-white" />
            </div>
          </div>
          <div className="text-white text-3xl" style={{ fontWeight: 800 }}>{fmt(totalValue)}</div>
          <div className={`flex items-center gap-1 mt-2 text-sm ${totalGain >= 0 ? 'text-blue-200' : 'text-red-300'}`}>
            {totalGain >= 0 ? <TrendingUp className="w-3.5 h-3.5" /> : <TrendingDown className="w-3.5 h-3.5" />}
            <span>{fmt(Math.abs(totalGain))} ({fmtPct(totalGainPct)}) all-time</span>
          </div>
        </div>

        <div className="bg-white rounded-2xl p-6 border border-slate-100 shadow-sm">
          <div className="flex items-center justify-between mb-4">
            <span className="text-slate-500 text-sm" style={{ fontWeight: 500 }}>Total Positions</span>
            <div className="w-9 h-9 rounded-lg bg-slate-50 flex items-center justify-center">
              <Layers className="w-4.5 h-4.5 text-slate-400" />
            </div>
          </div>
          <div className="text-slate-900 text-3xl" style={{ fontWeight: 800 }}>{holdings.length}</div>
          <p className="text-slate-400 text-sm mt-1">Across {portfolios.length} portfolios</p>
        </div>

        <div className="bg-white rounded-2xl p-6 border border-slate-100 shadow-sm">
          <div className="flex items-center justify-between mb-4">
            <span className="text-slate-500 text-sm" style={{ fontWeight: 500 }}>Total Return</span>
            <div className={`w-9 h-9 rounded-lg flex items-center justify-center ${totalGain >= 0 ? 'bg-emerald-50' : 'bg-red-50'}`}>
              <BarChart3 className={`w-4.5 h-4.5 ${totalGain >= 0 ? 'text-emerald-500' : 'text-red-500'}`} />
            </div>
          </div>
          <div className={`text-3xl ${totalGain >= 0 ? 'text-emerald-600' : 'text-red-600'}`} style={{ fontWeight: 800 }}>
            {fmtPct(totalGainPct)}
          </div>
          <p className="text-slate-400 text-sm mt-1">{totalGain >= 0 ? '+' : ''}{fmt(totalGain)} unrealized</p>
        </div>
      </div>

      {/* Portfolio Cards */}
      <div>
        <h2 className="text-slate-700 text-sm mb-4" style={{ fontWeight: 600 }}>All Portfolios</h2>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {portfolios.map(portfolio => {
            const value = getPortfolioValue(portfolio.id);
            const portHoldings = holdings.filter(h => h.portfolioId === portfolio.id);
            const portCost = portHoldings.reduce((s, h) => s + h.costBasis, 0);
            const portGain = value - portCost;
            const portGainPct = portCost > 0 ? (portGain / portCost) * 100 : 0;
            const pct = totalValue > 0 ? (value / totalValue) * 100 : 0;

            return (
              <Link key={portfolio.id} to={`/portfolio/${portfolio.id}`} className="block group">
                <div className="bg-white rounded-2xl border border-slate-100 shadow-sm hover:shadow-md transition-all duration-200 overflow-hidden group-hover:border-slate-200">
                  {/* Color bar */}
                  <div className="h-1.5 w-full" style={{ backgroundColor: portfolio.color }} />
                  <div className="p-6">
                    <div className="flex items-start justify-between mb-4">
                      <div className="flex items-center gap-3">
                        <div className="w-10 h-10 rounded-xl flex items-center justify-center" style={{ backgroundColor: portfolio.color + '18' }}>
                          <Briefcase className="w-5 h-5" style={{ color: portfolio.color }} />
                        </div>
                        <div>
                          <h3 className="text-slate-900 text-base" style={{ fontWeight: 600 }}>{portfolio.name}</h3>
                          <p className="text-slate-400 text-xs">{portHoldings.length} holdings</p>
                        </div>
                      </div>
                      <ArrowRight className="w-4 h-4 text-slate-300 group-hover:text-slate-500 transition-colors mt-0.5" />
                    </div>

                    <div className="mb-4">
                      <div className="text-slate-900 text-2xl" style={{ fontWeight: 700 }}>{fmt(value)}</div>
                      <div className={`flex items-center gap-1 mt-1 text-sm ${portGain >= 0 ? 'text-emerald-600' : 'text-red-500'}`}>
                        {portGain >= 0 ? <TrendingUp className="w-3.5 h-3.5" /> : <TrendingDown className="w-3.5 h-3.5" />}
                        <span style={{ fontWeight: 500 }}>{fmt(Math.abs(portGain))} ({fmtPct(portGainPct)})</span>
                      </div>
                    </div>

                    {/* Progress bar showing portfolio share */}
                    <div>
                      <div className="flex items-center justify-between mb-1.5">
                        <span className="text-slate-400 text-xs">Portfolio share</span>
                        <span className="text-slate-600 text-xs" style={{ fontWeight: 500 }}>{pct.toFixed(1)}%</span>
                      </div>
                      <div className="w-full bg-slate-100 rounded-full h-1.5">
                        <div className="h-1.5 rounded-full transition-all" style={{ width: `${pct}%`, backgroundColor: portfolio.color }} />
                      </div>
                    </div>

                    {/* Top holdings preview */}
                    {portHoldings.length > 0 && (
                      <div className="mt-4 flex gap-1.5 flex-wrap">
                        {portHoldings.slice(0, 4).map(h => (
                          <span key={h.id} className="px-2 py-0.5 rounded-md text-xs" style={{ backgroundColor: portfolio.color + '15', color: portfolio.color, fontWeight: 500 }}>
                            {h.asset.ticker}
                          </span>
                        ))}
                        {portHoldings.length > 4 && (
                          <span className="px-2 py-0.5 rounded-md text-xs bg-slate-100 text-slate-500" style={{ fontWeight: 500 }}>
                            +{portHoldings.length - 4}
                          </span>
                        )}
                      </div>
                    )}
                  </div>
                </div>
              </Link>
            );
          })}

          {/* Add portfolio card */}
          <button
            onClick={() => setShowModal(true)}
            className="bg-white rounded-2xl border-2 border-dashed border-slate-200 hover:border-blue-300 hover:bg-blue-50/30 transition-all duration-200 p-6 flex flex-col items-center justify-center gap-3 min-h-[200px] group"
          >
            <div className="w-12 h-12 rounded-xl bg-slate-100 group-hover:bg-blue-100 flex items-center justify-center transition-colors">
              <Plus className="w-6 h-6 text-slate-400 group-hover:text-blue-500 transition-colors" />
            </div>
            <div className="text-center">
              <p className="text-slate-600 text-sm group-hover:text-blue-600 transition-colors" style={{ fontWeight: 500 }}>Create New Portfolio</p>
              <p className="text-slate-400 text-xs mt-0.5">Track a new investment account</p>
            </div>
          </button>
        </div>
      </div>

      {/* Add Portfolio Modal */}
      {showModal && (
        <div className="fixed inset-0 bg-black/50 backdrop-blur-sm z-50 flex items-center justify-center p-4" onClick={() => setShowModal(false)}>
          <div className="bg-white rounded-2xl shadow-2xl w-full max-w-md" onClick={e => e.stopPropagation()}>
            <div className="flex items-center justify-between px-6 py-5 border-b border-slate-100">
              <h3 className="text-slate-900 text-lg" style={{ fontWeight: 700 }}>New Portfolio</h3>
              <button onClick={() => setShowModal(false)} className="w-8 h-8 rounded-lg flex items-center justify-center hover:bg-slate-100 transition-colors text-slate-400">
                <X className="w-4 h-4" />
              </button>
            </div>
            <form onSubmit={handleAdd} className="p-6 space-y-5">
              <div>
                <label className="block text-sm text-slate-700 mb-1.5" style={{ fontWeight: 500 }}>Portfolio Name *</label>
                <input
                  type="text"
                  value={form.name}
                  onChange={e => setForm(p => ({ ...p, name: e.target.value }))}
                  placeholder="e.g. Retirement 401k, Growth Fund"
                  className="w-full px-4 py-2.5 border border-slate-200 rounded-lg text-slate-900 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-500 text-sm"
                  autoFocus
                />
              </div>
              <div>
                <label className="block text-sm text-slate-700 mb-1.5" style={{ fontWeight: 500 }}>Description</label>
                <input
                  type="text"
                  value={form.description}
                  onChange={e => setForm(p => ({ ...p, description: e.target.value }))}
                  placeholder="Brief description of this portfolio"
                  className="w-full px-4 py-2.5 border border-slate-200 rounded-lg text-slate-900 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-500 text-sm"
                />
              </div>
              <div>
                <label className="block text-sm text-slate-700 mb-2" style={{ fontWeight: 500 }}>Color</label>
                <div className="flex gap-2 flex-wrap">
                  {PALETTE.map(c => (
                    <button
                      key={c}
                      type="button"
                      onClick={() => setForm(p => ({ ...p, color: c }))}
                      className={`w-8 h-8 rounded-full transition-transform ${form.color === c ? 'scale-125 ring-2 ring-offset-2 ring-slate-400' : 'hover:scale-110'}`}
                      style={{ backgroundColor: c }}
                    />
                  ))}
                </div>
              </div>
              <div className="flex gap-3 pt-2">
                <button type="button" onClick={() => setShowModal(false)} className="flex-1 py-2.5 border border-slate-200 rounded-lg text-slate-600 hover:bg-slate-50 text-sm transition-colors" style={{ fontWeight: 500 }}>
                  Cancel
                </button>
                <button type="submit" className="flex-1 py-2.5 bg-blue-600 hover:bg-blue-700 text-white rounded-lg text-sm transition-colors" style={{ fontWeight: 600 }}>
                  Create Portfolio
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

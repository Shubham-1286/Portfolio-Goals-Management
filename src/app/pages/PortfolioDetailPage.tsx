import React, { useState } from 'react';
import { useParams, Link, useNavigate } from 'react-router';
import { useAppContext } from '../context/AppContext';
import { PieChart, Pie, Cell, Tooltip, Legend, ResponsiveContainer } from 'recharts';
import { ArrowLeft, TrendingUp, TrendingDown, Plus, ChevronUp, ChevronDown } from 'lucide-react';

const fmt = (v: number) => v.toLocaleString('en-US', { style: 'currency', currency: 'USD', minimumFractionDigits: 2 });
const fmtPct = (v: number) => `${v >= 0 ? '+' : ''}${v.toFixed(2)}%`;

const CHART_COLORS = ['#2563eb', '#059669', '#d97706', '#7c3aed', '#dc2626', '#0891b2', '#be185d', '#65a30d', '#ea580c', '#9333ea'];

type SortKey = 'ticker' | 'qty' | 'avgPrice' | 'currentPrice' | 'value' | 'gainLoss';

const CustomTooltip = ({ active, payload }: any) => {
  if (active && payload?.length) {
    const d = payload[0];
    return (
      <div className="bg-white border border-slate-200 rounded-xl shadow-lg p-3 text-sm">
        <p className="text-slate-900" style={{ fontWeight: 600 }}>{d.name}</p>
        <p className="text-slate-600">{fmt(d.value)}</p>
        <p className="text-slate-400">{d.payload.pct?.toFixed(1)}%</p>
      </div>
    );
  }
  return null;
};

export function PortfolioDetailPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { portfolios, getPortfolioHoldings } = useAppContext();
  const [sortKey, setSortKey] = useState<SortKey>('value');
  const [sortDir, setSortDir] = useState<'asc' | 'desc'>('desc');

  const portfolio = portfolios.find(p => p.id === id);
  const holdings = getPortfolioHoldings(id!);

  if (!portfolio) {
    return (
      <div className="text-center py-20">
        <p className="text-slate-500">Portfolio not found.</p>
        <button onClick={() => navigate('/')} className="mt-4 text-blue-600 hover:underline text-sm">← Back to Dashboard</button>
      </div>
    );
  }

  const totalValue = holdings.reduce((s, h) => s + h.currentValue, 0);
  const totalCost = holdings.reduce((s, h) => s + h.costBasis, 0);
  const totalGain = totalValue - totalCost;
  const totalGainPct = totalCost > 0 ? (totalGain / totalCost) * 100 : 0;

  const chartData = holdings.map((h, i) => ({
    name: h.asset.ticker,
    value: h.currentValue,
    pct: totalValue > 0 ? (h.currentValue / totalValue) * 100 : 0,
    color: CHART_COLORS[i % CHART_COLORS.length],
  }));

  const toggleSort = (key: SortKey) => {
    if (sortKey === key) setSortDir(d => d === 'asc' ? 'desc' : 'asc');
    else { setSortKey(key); setSortDir('desc'); }
  };

  const sorted = [...holdings].sort((a, b) => {
    let va: number, vb: number;
    if (sortKey === 'ticker') return sortDir === 'asc' ? a.asset.ticker.localeCompare(b.asset.ticker) : b.asset.ticker.localeCompare(a.asset.ticker);
    if (sortKey === 'qty') { va = a.totalQuantity; vb = b.totalQuantity; }
    else if (sortKey === 'avgPrice') { va = a.averageBuyPrice; vb = b.averageBuyPrice; }
    else if (sortKey === 'currentPrice') { va = a.asset.currentPrice; vb = b.asset.currentPrice; }
    else if (sortKey === 'gainLoss') { va = a.gainLossPercent; vb = b.gainLossPercent; }
    else { va = a.currentValue; vb = b.currentValue; }
    return sortDir === 'asc' ? va - vb : vb - va;
  });

  const SortBtn = ({ k, label }: { k: SortKey; label: string }) => (
    <button onClick={() => toggleSort(k)} className="flex items-center gap-1 hover:text-slate-700 transition-colors group">
      {label}
      <span className="inline-flex flex-col gap-0.5">
        <ChevronUp className={`w-3 h-3 ${sortKey === k && sortDir === 'asc' ? 'text-blue-500' : 'text-slate-300'}`} />
        <ChevronDown className={`w-3 h-3 -mt-1 ${sortKey === k && sortDir === 'desc' ? 'text-blue-500' : 'text-slate-300'}`} />
      </span>
    </button>
  );

  return (
    <div className="space-y-8">
      {/* Breadcrumb */}
      <div className="flex items-center gap-2 text-sm text-slate-400">
        <Link to="/" className="hover:text-slate-600 transition-colors flex items-center gap-1">
          <ArrowLeft className="w-3.5 h-3.5" /> Dashboard
        </Link>
        <span>/</span>
        <span className="text-slate-700" style={{ fontWeight: 500 }}>{portfolio.name}</span>
      </div>

      {/* Header */}
      <div className="flex items-start justify-between">
        <div className="flex items-center gap-4">
          <div className="w-12 h-12 rounded-2xl flex items-center justify-center shadow-sm" style={{ backgroundColor: portfolio.color + '20' }}>
            <div className="w-5 h-5 rounded-full" style={{ backgroundColor: portfolio.color }} />
          </div>
          <div>
            <h1 className="text-2xl text-slate-900" style={{ fontWeight: 700 }}>{portfolio.name}</h1>
            {portfolio.description && <p className="text-slate-500 text-sm">{portfolio.description}</p>}
          </div>
        </div>
        <Link to="/transactions" className="flex items-center gap-2 px-4 py-2.5 bg-blue-600 hover:bg-blue-700 text-white rounded-lg text-sm transition-colors" style={{ fontWeight: 600 }}>
          <Plus className="w-4 h-4" /> Add Transaction
        </Link>
      </div>

      {/* Summary stats */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        {[
          { label: 'Current Value', value: fmt(totalValue), accent: portfolio.color },
          { label: 'Cost Basis', value: fmt(totalCost), accent: '#64748b' },
          { label: 'Total Gain/Loss', value: fmt(totalGain), accent: totalGain >= 0 ? '#059669' : '#dc2626', sub: fmtPct(totalGainPct) },
          { label: 'Holdings', value: `${holdings.length}`, accent: '#7c3aed', sub: 'positions' },
        ].map(s => (
          <div key={s.label} className="bg-white rounded-xl border border-slate-100 p-4 shadow-sm">
            <p className="text-slate-400 text-xs mb-2" style={{ fontWeight: 500 }}>{s.label}</p>
            <p className="text-lg" style={{ fontWeight: 700, color: s.accent }}>{s.value}</p>
            {s.sub && <p className="text-slate-400 text-xs mt-0.5" style={{ fontWeight: 500, color: s.accent }}>{s.sub}</p>}
          </div>
        ))}
      </div>

      {holdings.length === 0 ? (
        <div className="bg-white rounded-2xl border border-slate-100 p-16 text-center">
          <p className="text-slate-400">No holdings yet. Add transactions to get started.</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-5 gap-6">
          {/* Holdings Table */}
          <div className="lg:col-span-3 bg-white rounded-2xl border border-slate-100 shadow-sm overflow-hidden">
            <div className="px-6 py-4 border-b border-slate-50">
              <h2 className="text-slate-900 text-base" style={{ fontWeight: 600 }}>Holdings</h2>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead>
                  <tr className="border-b border-slate-50">
                    {[
                      { k: 'ticker' as SortKey, label: 'Asset' },
                      { k: 'qty' as SortKey, label: 'Qty' },
                      { k: 'avgPrice' as SortKey, label: 'Avg Cost' },
                      { k: 'currentPrice' as SortKey, label: 'Price' },
                      { k: 'value' as SortKey, label: 'Value' },
                      { k: 'gainLoss' as SortKey, label: 'Gain/Loss' },
                    ].map(col => (
                      <th key={col.k} className="text-left px-4 py-3 text-xs text-slate-400 uppercase tracking-wide" style={{ fontWeight: 600 }}>
                        <SortBtn k={col.k} label={col.label} />
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {sorted.map((h, i) => (
                    <tr key={h.id} className={`border-b border-slate-50 hover:bg-slate-50/60 transition-colors ${i === sorted.length - 1 ? 'border-b-0' : ''}`}>
                      <td className="px-4 py-3.5">
                        <div className="flex items-center gap-2.5">
                          <div className="w-8 h-8 rounded-lg flex items-center justify-center text-xs" style={{ backgroundColor: CHART_COLORS[holdings.indexOf(h) % CHART_COLORS.length] + '18', color: CHART_COLORS[holdings.indexOf(h) % CHART_COLORS.length], fontWeight: 700 }}>
                            {h.asset.ticker.slice(0, 2)}
                          </div>
                          <div>
                            <p className="text-slate-900 text-sm" style={{ fontWeight: 600 }}>{h.asset.ticker}</p>
                            <p className="text-slate-400 text-xs truncate max-w-[100px]">{h.asset.name.split(' ').slice(0, 2).join(' ')}</p>
                          </div>
                        </div>
                      </td>
                      <td className="px-4 py-3.5 text-slate-700 text-sm">{h.totalQuantity}</td>
                      <td className="px-4 py-3.5 text-slate-700 text-sm">{fmt(h.averageBuyPrice)}</td>
                      <td className="px-4 py-3.5">
                        <p className="text-slate-700 text-sm">{fmt(h.asset.currentPrice)}</p>
                        <p className={`text-xs ${h.asset.dayChangePercent >= 0 ? 'text-emerald-500' : 'text-red-500'}`} style={{ fontWeight: 500 }}>
                          {h.asset.dayChangePercent >= 0 ? '+' : ''}{h.asset.dayChangePercent.toFixed(2)}% today
                        </p>
                      </td>
                      <td className="px-4 py-3.5 text-slate-900 text-sm" style={{ fontWeight: 600 }}>{fmt(h.currentValue)}</td>
                      <td className="px-4 py-3.5">
                        <div className={`flex items-center gap-1 text-sm ${h.gainLoss >= 0 ? 'text-emerald-600' : 'text-red-500'}`}>
                          {h.gainLoss >= 0 ? <TrendingUp className="w-3.5 h-3.5" /> : <TrendingDown className="w-3.5 h-3.5" />}
                          <div>
                            <p style={{ fontWeight: 600 }}>{fmtPct(h.gainLossPercent)}</p>
                            <p className="text-xs">{fmt(Math.abs(h.gainLoss))}</p>
                          </div>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          {/* Pie Chart */}
          <div className="lg:col-span-2 bg-white rounded-2xl border border-slate-100 shadow-sm p-6">
            <h2 className="text-slate-900 text-base mb-4" style={{ fontWeight: 600 }}>Allocation</h2>
            <ResponsiveContainer width="100%" height={220}>
              <PieChart>
                <Pie data={chartData} cx="50%" cy="50%" innerRadius={55} outerRadius={90} paddingAngle={2} dataKey="value">
                  {chartData.map((entry, i) => (
                    <Cell key={i} fill={entry.color} />
                  ))}
                </Pie>
                <Tooltip content={<CustomTooltip />} />
              </PieChart>
            </ResponsiveContainer>
            <div className="space-y-2 mt-2">
              {chartData.map((d, i) => (
                <div key={i} className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <div className="w-2.5 h-2.5 rounded-full flex-shrink-0" style={{ backgroundColor: d.color }} />
                    <span className="text-slate-700 text-sm" style={{ fontWeight: 500 }}>{d.name}</span>
                  </div>
                  <div className="text-right">
                    <span className="text-slate-900 text-sm" style={{ fontWeight: 600 }}>{d.pct.toFixed(1)}%</span>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

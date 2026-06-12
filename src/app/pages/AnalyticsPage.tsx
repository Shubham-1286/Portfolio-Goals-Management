import React, { useState, useEffect } from 'react';
import { TrendingUp, TrendingDown, PieChart as PieChartIcon, Zap, Download, RefreshCw } from 'lucide-react';
import { PieChart, Pie, BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer, Cell } from 'recharts';
import { analyticsAPI } from '../../api/resources';
import { fmt, fmtPct, downloadJSON, notifySuccess, notifyError } from '../../utils/helpers';

const COLORS = ['#2563eb', '#059669', '#7c3aed', '#d97706', '#dc2626', '#0891b2', '#be185d', '#65a30d'];

export function AnalyticsPage() {
  const [portfolioPerformance, setPortfolioPerformance] = useState<any[]>([]);
  const [topAssets, setTopAssets] = useState<any[]>([]);
  const [sectorAllocation, setSectorAllocation] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadAnalytics = async () => {
    try {
      setLoading(true);
      setError(null);
      const [perf, assets, sectors] = await Promise.all([
        analyticsAPI.getPortfolioPerformance(),
        analyticsAPI.getTopAssets(10),
        analyticsAPI.getSectorAllocation(),
      ]);

      setPortfolioPerformance(perf.data || []);
      setTopAssets(assets.data || []);
      setSectorAllocation(sectors.data || []);
    } catch (err: any) {
      const errorMsg = err?.message || 'Failed to load analytics';
      setError(errorMsg);
      notifyError(errorMsg);
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadAnalytics();
  }, []);

  const handleExportAnalytics = () => {
    const data = {
      exportDate: new Date().toISOString(),
      portfolioPerformance,
      topAssets,
      sectorAllocation,
    };
    downloadJSON(data, `analytics-${new Date().toISOString().split('T')[0]}.json`);
    notifySuccess('Analytics exported successfully');
  };

  const totalPortfolioValue = portfolioPerformance.reduce((sum, p) => sum + p.currentValue, 0);
  const totalGainLoss = portfolioPerformance.reduce((sum, p) => sum + p.gainLoss, 0);
  const averageGainPercent = portfolioPerformance.length > 0
    ? portfolioPerformance.reduce((sum, p) => sum + p.gainLossPercent, 0) / portfolioPerformance.length
    : 0;

  if (error) {
    return (
      <div className="space-y-4">
        <div className="bg-red-50 border border-red-200 rounded-lg p-4">
          <p className="text-red-800 text-sm">{error}</p>
          <button
            onClick={loadAnalytics}
            className="mt-3 px-4 py-2 bg-red-600 hover:bg-red-700 text-white rounded text-sm transition-colors"
          >
            Try Again
          </button>
        </div>
      </div>
    );
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-[400px]">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto mb-4"></div>
          <p className="text-slate-600">Loading analytics...</p>
        </div>
      </div>
    );
  }

  const hasData = portfolioPerformance.length > 0 || topAssets.length > 0 || sectorAllocation.length > 0;

  return (
    <div className="space-y-8">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl text-slate-900" style={{ fontWeight: 700 }}>Analytics & Insights</h1>
          <p className="text-slate-500 text-sm mt-1">Advanced portfolio performance metrics and analysis</p>
        </div>
        <div className="flex items-center gap-2">
          <button
            onClick={loadAnalytics}
            disabled={loading}
            className="flex items-center gap-2 px-4 py-2.5 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-lg text-sm transition-colors disabled:opacity-50"
            style={{ fontWeight: 600 }}
          >
            <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} /> Refresh
          </button>
          <button
            onClick={handleExportAnalytics}
            disabled={!hasData}
            className="flex items-center gap-2 px-4 py-2.5 bg-blue-600 hover:bg-blue-700 text-white rounded-lg text-sm transition-colors disabled:opacity-50"
            style={{ fontWeight: 600 }}
          >
            <Download className="w-4 h-4" /> Export Report
          </button>
        </div>
      </div>

      {/* Empty State */}
      {!hasData && (
        <div className="bg-blue-50 border border-blue-200 rounded-lg p-8 text-center">
          <PieChartIcon className="w-12 h-12 text-blue-400 mx-auto mb-4" />
          <h3 className="text-lg text-slate-900 mb-2" style={{ fontWeight: 600 }}>No Data Available</h3>
          <p className="text-slate-600 text-sm mb-4">Create portfolios and add transactions to see analytics insights.</p>
          <a
            href="/portfolio"
            className="inline-block px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded text-sm transition-colors"
            style={{ fontWeight: 600 }}
          >
            Go to Portfolios
          </a>
        </div>
      )}

      {/* Summary Cards */}
      {hasData && (
      <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
        <div className="bg-white rounded-2xl border border-slate-100 p-6 shadow-sm">
          <div className="flex items-center justify-between mb-4">
            <span className="text-slate-500 text-sm" style={{ fontWeight: 500 }}>Total Portfolio Value</span>
            <Zap className="w-4 h-4 text-blue-600" />
          </div>
          <div className="text-slate-900 text-3xl" style={{ fontWeight: 800 }}>{fmt(totalPortfolioValue)}</div>
          <p className="text-slate-400 text-sm mt-1">{portfolioPerformance.length} portfolios</p>
        </div>

        <div className="bg-white rounded-2xl border border-slate-100 p-6 shadow-sm">
          <div className="flex items-center justify-between mb-4">
            <span className="text-slate-500 text-sm" style={{ fontWeight: 500 }}>Total Gain/Loss</span>
            <div className={totalGainLoss >= 0 ? 'text-emerald-600' : 'text-red-600'}>
              {totalGainLoss >= 0 ? <TrendingUp className="w-4 h-4" /> : <TrendingDown className="w-4 h-4" />}
            </div>
          </div>
          <div className={`text-3xl ${totalGainLoss >= 0 ? 'text-emerald-600' : 'text-red-600'}`} style={{ fontWeight: 800 }}>
            {fmt(totalGainLoss)}
          </div>
          <p className={`text-sm mt-1 ${totalGainLoss >= 0 ? 'text-emerald-600' : 'text-red-600'}`}>
            {fmtPct(averageGainPercent)} average return
          </p>
        </div>

        <div className="bg-white rounded-2xl border border-slate-100 p-6 shadow-sm">
          <div className="flex items-center justify-between mb-4">
            <span className="text-slate-500 text-sm" style={{ fontWeight: 500 }}>Portfolio Composition</span>
            <PieChartIcon className="w-4 h-4 text-purple-600" />
          </div>
          <div className="text-slate-900 text-3xl" style={{ fontWeight: 800 }}>{sectorAllocation.length}</div>
          <p className="text-slate-400 text-sm mt-1">sectors represented</p>
        </div>
      </div>
      )}

      {/* Charts */}
      {hasData && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Sector Allocation Pie Chart */}
          <div className="bg-white rounded-2xl border border-slate-100 p-6 shadow-sm">
            <h2 className="text-slate-900 text-lg" style={{ fontWeight: 600 }}>Sector Allocation</h2>
            <ResponsiveContainer width="100%" height={300}>
              <PieChart>
                <Pie
                  data={sectorAllocation}
                  dataKey="value"
                  nameKey="sector"
                  cx="50%"
                  cy="50%"
                  outerRadius={80}
                  label={({ name, percentage }) => `${name} ${percentage.toFixed(0)}%`}
                >
                  {sectorAllocation.map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                  ))}
                </Pie>
                <Tooltip formatter={(value: any) => fmt(value)} />
              </PieChart>
            </ResponsiveContainer>
          </div>

          {/* Top Assets Bar Chart */}
          <div className="bg-white rounded-2xl border border-slate-100 p-6 shadow-sm">
            <h2 className="text-slate-900 text-lg" style={{ fontWeight: 600 }}>Top Performers</h2>
            <ResponsiveContainer width="100%" height={300}>
              <BarChart data={topAssets.slice(0, 5)}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                <XAxis dataKey="ticker" stroke="#94a3b8" />
                <YAxis stroke="#94a3b8" />
                <Tooltip
                  contentStyle={{ backgroundColor: '#fff', border: '1px solid #e2e8f0', borderRadius: '8px' }}
                  formatter={(value: any) => fmtPct(Number(value))}
                />
                <Bar dataKey="gainLossPercent" fill="#2563eb" radius={[8, 8, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      )}

      {/* Portfolio Performance Table */}
      {hasData && (
      <div className="bg-white rounded-2xl border border-slate-100 shadow-sm overflow-hidden">
        <div className="p-6 border-b border-slate-100">
          <h2 className="text-slate-900 text-lg" style={{ fontWeight: 600 }}>Portfolio Performance</h2>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead>
              <tr className="border-b border-slate-100 bg-slate-50/50">
                <th className="text-left px-6 py-4 text-xs text-slate-400 uppercase tracking-wide" style={{ fontWeight: 600 }}>Portfolio</th>
                <th className="text-right px-6 py-4 text-xs text-slate-400 uppercase tracking-wide" style={{ fontWeight: 600 }}>Transactions</th>
                <th className="text-right px-6 py-4 text-xs text-slate-400 uppercase tracking-wide" style={{ fontWeight: 600 }}>Value</th>
                <th className="text-right px-6 py-4 text-xs text-slate-400 uppercase tracking-wide" style={{ fontWeight: 600 }}>Cost Basis</th>
                <th className="text-right px-6 py-4 text-xs text-slate-400 uppercase tracking-wide" style={{ fontWeight: 600 }}>Gain/Loss</th>
                <th className="text-right px-6 py-4 text-xs text-slate-400 uppercase tracking-wide" style={{ fontWeight: 600 }}>Return %</th>
              </tr>
            </thead>
            <tbody>
              {portfolioPerformance.map((p, i) => (
                <tr key={p.portfolioId} className={`border-b border-slate-50 ${i === portfolioPerformance.length - 1 ? 'border-b-0' : ''}`}>
                  <td className="px-6 py-4 text-slate-900 text-sm" style={{ fontWeight: 500 }}>{p.portfolioName}</td>
                  <td className="text-right px-6 py-4 text-slate-600 text-sm">{p.transactionCount}</td>
                  <td className="text-right px-6 py-4 text-slate-900 text-sm" style={{ fontWeight: 600 }}>{fmt(p.currentValue)}</td>
                  <td className="text-right px-6 py-4 text-slate-600 text-sm">{fmt(p.costBasis)}</td>
                  <td className={`text-right px-6 py-4 text-sm ${p.gainLoss >= 0 ? 'text-emerald-600' : 'text-red-600'}`} style={{ fontWeight: 500 }}>
                    {fmt(p.gainLoss)}
                  </td>
                  <td className={`text-right px-6 py-4 text-sm ${p.gainLossPercent >= 0 ? 'text-emerald-600' : 'text-red-600'}`} style={{ fontWeight: 600 }}>
                    {fmtPct(p.gainLossPercent)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
      )}

      {/* Top Assets Detailed List */}
      {topAssets.length > 0 && (
        <div className="bg-white rounded-2xl border border-slate-100 shadow-sm overflow-hidden">
          <div className="p-6 border-b border-slate-100">
            <h2 className="text-slate-900 text-lg" style={{ fontWeight: 600 }}>Top Individual Assets</h2>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead>
                <tr className="border-b border-slate-100 bg-slate-50/50">
                  <th className="text-left px-6 py-4 text-xs text-slate-400 uppercase tracking-wide" style={{ fontWeight: 600 }}>Ticker</th>
                  <th className="text-left px-6 py-4 text-xs text-slate-400 uppercase tracking-wide" style={{ fontWeight: 600 }}>Name</th>
                  <th className="text-left px-6 py-4 text-xs text-slate-400 uppercase tracking-wide" style={{ fontWeight: 600 }}>Sector</th>
                  <th className="text-right px-6 py-4 text-xs text-slate-400 uppercase tracking-wide" style={{ fontWeight: 600 }}>Quantity</th>
                  <th className="text-right px-6 py-4 text-xs text-slate-400 uppercase tracking-wide" style={{ fontWeight: 600 }}>Value</th>
                  <th className="text-right px-6 py-4 text-xs text-slate-400 uppercase tracking-wide" style={{ fontWeight: 600 }}>Return %</th>
                </tr>
              </thead>
              <tbody>
                {topAssets.map((a, i) => (
                  <tr key={a.ticker} className={`border-b border-slate-50 hover:bg-slate-50/50 ${i === topAssets.length - 1 ? 'border-b-0' : ''}`}>
                    <td className="px-6 py-4 text-slate-900 text-sm" style={{ fontWeight: 600 }}>{a.ticker}</td>
                    <td className="px-6 py-4 text-slate-600 text-sm">{a.name}</td>
                    <td className="px-6 py-4 text-slate-500 text-xs">{a.sector}</td>
                    <td className="text-right px-6 py-4 text-slate-600 text-sm">{a.quantity.toFixed(4)}</td>
                    <td className="text-right px-6 py-4 text-slate-900 text-sm" style={{ fontWeight: 600 }}>{fmt(a.currentValue)}</td>
                    <td className={`text-right px-6 py-4 text-sm ${a.gainLossPercent >= 0 ? 'text-emerald-600' : 'text-red-600'}`} style={{ fontWeight: 600 }}>
                      {fmtPct(a.gainLossPercent)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}

export default AnalyticsPage;

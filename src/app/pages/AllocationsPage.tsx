import React, { useState, useMemo } from 'react';
import { useAppContext, Holding, Goal } from '../context/AppContext';
import { Link2, AlertCircle, CheckCircle, ChevronRight, X, Info } from 'lucide-react';

const fmt = (v: number) => v.toLocaleString('en-US', { style: 'currency', currency: 'USD', minimumFractionDigits: 0, maximumFractionDigits: 0 });
const fmtFull = (v: number) => v.toLocaleString('en-US', { style: 'currency', currency: 'USD', minimumFractionDigits: 2 });

const CHART_COLORS = ['#2563eb', '#059669', '#d97706', '#7c3aed', '#dc2626', '#0891b2', '#be185d', '#65a30d', '#ea580c', '#9333ea'];

function AllocationEditor({
  holding,
  onClose,
}: {
  holding: Holding;
  onClose: () => void;
}) {
  const { goals, allocations, updateAllocation, getHoldingTotalAllocated } = useAppContext();
  const [drafts, setDrafts] = useState<Record<string, number>>(() => {
    const init: Record<string, number> = {};
    goals.forEach(g => {
      const alloc = allocations.find(a => a.holdingId === holding.id && a.goalId === g.id);
      init[g.id] = alloc?.percentage ?? 0;
    });
    return init;
  });
  const [isSaving, setIsSaving] = useState(false);
  const [saveError, setSaveError] = useState('');

  const totalAllocated = Object.values(drafts).reduce((s, v) => s + v, 0);
  const isOverAllocated = totalAllocated > 100;

  const handleSave = async () => {
    if (isOverAllocated || isSaving) return;

    try {
      setIsSaving(true);
      setSaveError('');

      await Promise.all(
        goals.map(g => updateAllocation(holding.id, g.id, drafts[g.id] ?? 0))
      );

      onClose();
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Failed to save allocations';
      setSaveError(message);
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <div className="bg-white rounded-2xl border border-slate-200 shadow-xl overflow-hidden">
      {/* Header */}
      <div className="flex items-center justify-between px-5 py-4 border-b border-slate-100 bg-slate-50/50">
        <div className="flex items-center gap-3">
          <div className="w-9 h-9 rounded-xl flex items-center justify-center text-sm" style={{ backgroundColor: '#2563eb18', color: '#2563eb', fontWeight: 700 }}>
            {holding.asset.ticker.slice(0, 2)}
          </div>
          <div>
            <p className="text-slate-900 text-sm" style={{ fontWeight: 700 }}>{holding.asset.ticker} — {holding.asset.name.split(' ').slice(0, 2).join(' ')}</p>
            <p className="text-slate-400 text-xs">{fmtFull(holding.currentValue)} current value · {holding.totalQuantity} shares</p>
          </div>
        </div>
        <button onClick={onClose} className="w-7 h-7 flex items-center justify-center rounded-lg hover:bg-slate-200 transition-colors text-slate-400">
          <X className="w-3.5 h-3.5" />
        </button>
      </div>

      {/* Total allocated bar */}
      <div className="px-5 py-3 border-b border-slate-100">
        <div className="flex items-center justify-between mb-1.5">
          <span className="text-xs text-slate-500" style={{ fontWeight: 500 }}>Total Allocated</span>
          <span className={`text-sm ${isOverAllocated ? 'text-red-600' : totalAllocated === 100 ? 'text-emerald-600' : 'text-slate-700'}`} style={{ fontWeight: 700 }}>
            {totalAllocated}%
          </span>
        </div>
        <div className="w-full bg-slate-100 rounded-full h-2 overflow-hidden">
          <div
            className={`h-full rounded-full transition-all ${isOverAllocated ? 'bg-red-500' : 'bg-blue-500'}`}
            style={{ width: `${Math.min(totalAllocated, 100)}%` }}
          />
        </div>
        {isOverAllocated && (
          <p className="flex items-center gap-1 text-red-500 text-xs mt-1.5">
            <AlertCircle className="w-3.5 h-3.5" /> Total cannot exceed 100%. Reduce some allocations.
          </p>
        )}
        {totalAllocated === 100 && (
          <p className="flex items-center gap-1 text-emerald-500 text-xs mt-1.5">
            <CheckCircle className="w-3.5 h-3.5" /> Fully allocated across goals.
          </p>
        )}
      </div>

      {saveError && (
        <div className="px-5 pt-3">
          <div className="rounded-lg border border-red-100 bg-red-50 px-3 py-2 text-sm text-red-700">
            {saveError}
          </div>
        </div>
      )}

      {/* Goal allocations */}
      <div className="divide-y divide-slate-50">
        {goals.map(goal => {
          const pct = drafts[goal.id] ?? 0;
          const allocatedValue = holding.currentValue * pct / 100;
          return (
            <div key={goal.id} className="px-5 py-3.5">
              <div className="flex items-center gap-3 mb-2.5">
                <span className="text-lg">{goal.icon}</span>
                <div className="flex-1 min-w-0">
                  <p className="text-slate-800 text-sm" style={{ fontWeight: 600 }}>{goal.name}</p>
                  <p className="text-slate-400 text-xs">{pct > 0 ? `Allocating ${fmtFull(allocatedValue)}` : 'Not allocated'}</p>
                </div>
                <div className="flex items-center gap-2">
                  <input
                    type="range"
                    min={0}
                    max={100}
                    step={5}
                    value={pct}
                    onChange={e => setDrafts(d => ({ ...d, [goal.id]: parseInt(e.target.value) }))}
                    className="w-20 accent-blue-600"
                  />
                  <div className="relative w-16">
                    <input
                      type="number"
                      min={0}
                      max={100}
                      value={pct}
                      onChange={e => {
                        const v = Math.max(0, Math.min(100, parseInt(e.target.value) || 0));
                        setDrafts(d => ({ ...d, [goal.id]: v }));
                      }}
                      className="w-full pr-5 pl-2 py-1.5 border border-slate-200 rounded-lg text-slate-900 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 text-right"
                      style={{ fontWeight: 600 }}
                    />
                    <span className="absolute right-2 top-1/2 -translate-y-1/2 text-slate-400 text-xs">%</span>
                  </div>
                </div>
              </div>
              {pct > 0 && (
                <div className="w-full bg-slate-100 rounded-full h-1">
                  <div className="h-full rounded-full transition-all" style={{ width: `${pct}%`, backgroundColor: goal.color }} />
                </div>
              )}
            </div>
          );
        })}
      </div>

      {goals.length === 0 && (
        <div className="px-5 py-8 text-center">
          <p className="text-slate-400 text-sm">No goals yet. <Link2 className="w-3.5 h-3.5 inline" /> Create a goal first.</p>
        </div>
      )}

      {/* Save */}
      <div className="px-5 py-4 border-t border-slate-100 bg-slate-50/50">
        <button
          onClick={handleSave}
          disabled={isOverAllocated || isSaving}
          className={`w-full py-2.5 rounded-lg text-sm transition-colors ${isOverAllocated || isSaving ? 'bg-slate-200 text-slate-400 cursor-not-allowed' : 'bg-blue-600 hover:bg-blue-700 text-white'}`}
          style={{ fontWeight: 600 }}
        >
          {isSaving ? 'Saving...' : 'Save Allocations'}
        </button>
      </div>
    </div>
  );
}

export function AllocationsPage() {
  const { portfolios, holdings, goals, allocations, getGoalFundedAmount, getHoldingTotalAllocated, loading, error } = useAppContext();
  const [selectedHolding, setSelectedHolding] = useState<Holding | null>(null);

  const groupedHoldings = useMemo(() => {
    return portfolios.map(p => ({
      portfolio: p,
      holdings: holdings.filter(h => h.portfolioId === p.id),
    })).filter(g => g.holdings.length > 0);
  }, [portfolios, holdings]);

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-[400px]">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto mb-4"></div>
          <p className="text-slate-600">Loading your allocations...</p>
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
          <h2 className="text-xl font-semibold text-slate-900 mb-2">Failed to load allocations</h2>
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
      <div>
        <h1 className="text-2xl text-slate-900" style={{ fontWeight: 700 }}>Fund Your Goals</h1>
        <p className="text-slate-500 text-sm mt-1">Allocate percentages of your holdings to fund specific financial goals</p>
      </div>

      {/* Info banner */}
      <div className="flex items-start gap-3 p-4 bg-blue-50 border border-blue-100 rounded-xl">
        <Info className="w-4.5 h-4.5 text-blue-500 mt-0.5 flex-shrink-0" />
        <p className="text-blue-700 text-sm">
          Select a holding from the left panel to manage how much of it funds each goal. A single holding can be split across multiple goals — just ensure the total doesn't exceed 100%.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* LEFT PANEL: Holdings */}
        <div className="space-y-4">
          <h2 className="text-slate-700 text-sm flex items-center gap-2" style={{ fontWeight: 600 }}>
            <div className="w-2 h-2 rounded-full bg-blue-500" />
            Your Holdings
            <span className="text-slate-400 ml-auto" style={{ fontWeight: 400 }}>{holdings.length} positions</span>
          </h2>

          {groupedHoldings.length === 0 ? (
            <div className="bg-white rounded-2xl border border-dashed border-slate-200 p-10 text-center">
              <p className="text-slate-400 text-sm">No holdings found. Add transactions first.</p>
            </div>
          ) : (
            groupedHoldings.map(({ portfolio, holdings: portHoldings }) => (
              <div key={portfolio.id} className="bg-white rounded-2xl border border-slate-100 shadow-sm overflow-hidden">
                <div className="flex items-center gap-2 px-4 py-3 border-b border-slate-50" style={{ backgroundColor: portfolio.color + '08' }}>
                  <div className="w-2.5 h-2.5 rounded-full flex-shrink-0" style={{ backgroundColor: portfolio.color }} />
                  <span className="text-slate-700 text-sm" style={{ fontWeight: 600 }}>{portfolio.name}</span>
                </div>
                <div className="divide-y divide-slate-50">
                  {portHoldings.map((h, idx) => {
                    const totalAlloc = getHoldingTotalAllocated(h.id);
                    const isSelected = selectedHolding?.id === h.id;
                    const isOver = totalAlloc > 100;

                    return (
                      <button
                        key={h.id}
                        onClick={() => setSelectedHolding(isSelected ? null : h)}
                        className={`w-full flex items-center gap-3 px-4 py-3.5 hover:bg-slate-50 transition-all text-left ${isSelected ? 'bg-blue-50/70 border-l-2 border-l-blue-500' : 'border-l-2 border-l-transparent'}`}
                      >
                        <div className="w-9 h-9 rounded-xl flex items-center justify-center text-xs flex-shrink-0" style={{ backgroundColor: CHART_COLORS[idx % CHART_COLORS.length] + '18', color: CHART_COLORS[idx % CHART_COLORS.length], fontWeight: 700 }}>
                          {h.asset.ticker.slice(0, 2)}
                        </div>
                        <div className="flex-1 min-w-0">
                          <div className="flex items-center justify-between mb-1">
                            <p className="text-slate-900 text-sm" style={{ fontWeight: 600 }}>{h.asset.ticker}</p>
                            <p className="text-slate-700 text-sm" style={{ fontWeight: 600 }}>{fmtFull(h.currentValue)}</p>
                          </div>
                          <div className="flex items-center justify-between">
                            <p className="text-slate-400 text-xs">{h.asset.name.split(' ').slice(0, 2).join(' ')} · {h.totalQuantity} shares</p>
                            <div className="flex items-center gap-1">
                              {isOver ? (
                                <span className="text-red-500 text-xs flex items-center gap-0.5" style={{ fontWeight: 600 }}>
                                  <AlertCircle className="w-3 h-3" /> {totalAlloc}%
                                </span>
                              ) : totalAlloc > 0 ? (
                                <span className="text-emerald-600 text-xs flex items-center gap-0.5" style={{ fontWeight: 600 }}>
                                  <CheckCircle className="w-3 h-3" /> {totalAlloc}%
                                </span>
                              ) : (
                                <span className="text-slate-300 text-xs">0% allocated</span>
                              )}
                            </div>
                          </div>
                          {totalAlloc > 0 && (
                            <div className="w-full bg-slate-100 rounded-full h-1 mt-1.5">
                              <div className={`h-full rounded-full ${isOver ? 'bg-red-500' : 'bg-emerald-500'}`} style={{ width: `${Math.min(totalAlloc, 100)}%` }} />
                            </div>
                          )}
                        </div>
                        <ChevronRight className={`w-4 h-4 flex-shrink-0 transition-transform ${isSelected ? 'rotate-90 text-blue-500' : 'text-slate-300'}`} />
                      </button>
                    );
                  })}
                </div>
              </div>
            ))
          )}
        </div>

        {/* RIGHT PANEL: Goals / Editor */}
        <div className="space-y-4">
          <h2 className="text-slate-700 text-sm flex items-center gap-2" style={{ fontWeight: 600 }}>
            <div className="w-2 h-2 rounded-full bg-emerald-500" />
            {selectedHolding ? `Allocate ${selectedHolding.asset.ticker}` : 'Your Goals'}
          </h2>

          {selectedHolding ? (
            <AllocationEditor holding={selectedHolding} onClose={() => setSelectedHolding(null)} />
          ) : (
            <div className="space-y-3">
              {goals.length === 0 ? (
                <div className="bg-white rounded-2xl border border-dashed border-slate-200 p-10 text-center">
                  <p className="text-slate-400 text-sm">No goals yet. Create goals to start allocating.</p>
                </div>
              ) : (
                goals.map(goal => {
                  const funded = getGoalFundedAmount(goal.id);
                  const pct = goal.targetAmount > 0 ? Math.min((funded / goal.targetAmount) * 100, 100) : 0;
                  const goalAllocs = allocations.filter(a => a.goalId === goal.id);

                  return (
                    <div key={goal.id} className="bg-white rounded-2xl border border-slate-100 shadow-sm p-5">
                      <div className="flex items-start gap-3 mb-4">
                        <div className="w-10 h-10 rounded-xl flex items-center justify-center text-xl flex-shrink-0" style={{ backgroundColor: goal.color + '18' }}>
                          {goal.icon}
                        </div>
                        <div className="flex-1 min-w-0">
                          <p className="text-slate-900 text-sm" style={{ fontWeight: 700 }}>{goal.name}</p>
                          <p className="text-slate-400 text-xs">Target: {fmt(goal.targetAmount)}</p>
                        </div>
                        <div className="text-right">
                          <p className="text-sm" style={{ fontWeight: 700, color: goal.color }}>{fmt(funded)}</p>
                          <p className="text-slate-400 text-xs">{pct.toFixed(1)}% funded</p>
                        </div>
                      </div>

                      <div className="w-full bg-slate-100 rounded-full h-2 mb-3 overflow-hidden">
                        <div className="h-full rounded-full transition-all" style={{ width: `${pct}%`, backgroundColor: goal.color }} />
                      </div>

                      {goalAllocs.length > 0 ? (
                        <div>
                          <p className="text-slate-400 text-xs mb-1.5" style={{ fontWeight: 500 }}>Holdings contributing:</p>
                          <div className="flex flex-wrap gap-1.5">
                            {goalAllocs.map(alloc => {
                              const h = holdings.find(hh => hh.id === alloc.holdingId);
                              if (!h) return null;
                              const contributed = h.currentValue * alloc.percentage / 100;
                              return (
                                <button
                                  key={alloc.id}
                                  onClick={() => setSelectedHolding(h)}
                                  className="flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs hover:opacity-80 transition-opacity cursor-pointer"
                                  style={{ backgroundColor: goal.color + '12', color: goal.color }}
                                >
                                  <span style={{ fontWeight: 700 }}>{h.asset.ticker}</span>
                                  <span style={{ fontWeight: 500 }}>{alloc.percentage}% · {fmt(contributed)}</span>
                                </button>
                              );
                            })}
                          </div>
                        </div>
                      ) : (
                        <p className="text-slate-300 text-xs text-center py-1">
                          No holdings allocated — select a holding from the left panel
                        </p>
                      )}
                    </div>
                  );
                })
              )}

              <div className="bg-slate-50 rounded-xl border border-dashed border-slate-200 p-4 text-center">
                <p className="text-slate-400 text-sm">
                  ← Select a holding from the left to edit its goal allocations
                </p>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

import React, { useState } from 'react';
import { useAppContext } from '../context/AppContext';
import { Plus, X, Target, Calendar, TrendingUp, Trash2 } from 'lucide-react';
import { RadialBarChart, RadialBar, ResponsiveContainer, PolarAngleAxis } from 'recharts';

const fmt = (v: number) => v.toLocaleString('en-US', { style: 'currency', currency: 'USD', minimumFractionDigits: 0, maximumFractionDigits: 0 });
const fmtFull = (v: number) => v.toLocaleString('en-US', { style: 'currency', currency: 'USD', minimumFractionDigits: 2 });

const GOAL_COLORS = ['#2563eb', '#059669', '#7c3aed', '#d97706', '#dc2626', '#0891b2', '#be185d'];
const GOAL_ICONS = ['🏖️', '🏠', '🚗', '💰', '🎓', '✈️', '🏋️', '💍', '🌏', '🏗️'];

function GoalRadialChart({ pct, color }: { pct: number; color: string }) {
  const data = [{ value: Math.min(pct, 100) }];
  return (
    <div className="relative w-24 h-24">
      <ResponsiveContainer width="100%" height="100%">
        <RadialBarChart cx="50%" cy="50%" innerRadius="65%" outerRadius="100%" barSize={8} data={data} startAngle={90} endAngle={-270}>
          <PolarAngleAxis type="number" domain={[0, 100]} angleAxisId={0} tick={false} />
          <RadialBar background={{ fill: '#f1f5f9' }} dataKey="value" fill={color} cornerRadius={4} />
        </RadialBarChart>
      </ResponsiveContainer>
      <div className="absolute inset-0 flex items-center justify-center">
        <span className="text-base" style={{ fontWeight: 800, color }}>{Math.round(pct)}%</span>
      </div>
    </div>
  );
}

export function GoalsPage() {
  const { goals, addGoal, deleteGoal, getGoalFundedAmount, allocations, holdings, loading, error: apiError } = useAppContext();
  const [showModal, setShowModal] = useState(false);
  const [form, setForm] = useState({ name: '', targetAmount: '', targetDate: '', description: '', color: GOAL_COLORS[0], icon: GOAL_ICONS[0] });
  const [formError, setFormError] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [deletingId, setDeletingId] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError('');
    
    // Validation: Name
    if (!form.name || !form.name.trim()) {
      setFormError('Please enter a goal name.');
      return;
    }

    // Validation: Target Amount
    if (!form.targetAmount) {
      setFormError('Please enter a target amount.');
      return;
    }

    const targetAmount = parseFloat(form.targetAmount);
    if (isNaN(targetAmount) || targetAmount <= 0) {
      setFormError('Target amount must be greater than zero.');
      return;
    }

    // Validation: Target Date
    if (!form.targetDate) {
      setFormError('Please select a target date.');
      return;
    }

    const targetDate = new Date(form.targetDate);
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    
    if (targetDate < today) {
      setFormError('Target date must be in the future.');
      return;
    }

    // Validation: Duplicate name
    if (goals.some(g => g.name.toLowerCase() === form.name.toLowerCase().trim())) {
      setFormError('A goal with this name already exists.');
      return;
    }

    try {
      setIsSubmitting(true);
      await addGoal({ 
        name: form.name.trim(), 
        targetAmount, 
        targetDate: form.targetDate, 
        description: form.description.trim(), 
        color: form.color, 
        icon: form.icon 
      });
      setForm({ name: '', targetAmount: '', targetDate: '', description: '', color: GOAL_COLORS[0], icon: GOAL_ICONS[0] });
      setShowModal(false);
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Failed to create goal';
      setFormError(message);
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleDeleteGoal = async (goalId: string, goalName: string) => {
    if (!window.confirm(`Are you sure you want to delete "${goalName}"? This action cannot be undone.`)) {
      return;
    }

    try {
      setDeletingId(goalId);
      await deleteGoal(goalId);
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Failed to delete goal';
      alert(message);
    } finally {
      setDeletingId(null);
    }
  };

  const totalFunded = goals.reduce((s, g) => s + getGoalFundedAmount(g.id), 0);
  const totalTarget = goals.reduce((s, g) => s + g.targetAmount, 0);

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-[400px]">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto mb-4"></div>
          <p className="text-slate-600">Loading your goals...</p>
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
          <h2 className="text-xl font-semibold text-slate-900 mb-2">Failed to load goals</h2>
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
          <h1 className="text-2xl text-slate-900" style={{ fontWeight: 700 }}>Financial Goals</h1>
          <p className="text-slate-500 text-sm mt-1">Track progress toward your investment milestones</p>
        </div>
        <button
          onClick={() => setShowModal(true)}
          className="flex items-center gap-2 px-4 py-2.5 bg-blue-600 hover:bg-blue-700 text-white rounded-lg text-sm transition-colors shadow-sm"
          style={{ fontWeight: 600 }}
        >
          <Plus className="w-4 h-4" /> New Goal
        </button>
      </div>

      {/* Summary */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
        <div className="bg-white rounded-2xl border border-slate-100 shadow-sm p-5">
          <p className="text-slate-400 text-xs mb-2" style={{ fontWeight: 500 }}>Total Goals</p>
          <p className="text-slate-900 text-3xl" style={{ fontWeight: 800 }}>{goals.length}</p>
          <p className="text-slate-400 text-xs mt-1">active financial goals</p>
        </div>
        <div className="bg-white rounded-2xl border border-slate-100 shadow-sm p-5">
          <p className="text-slate-400 text-xs mb-2" style={{ fontWeight: 500 }}>Total Funded</p>
          <p className="text-emerald-600 text-3xl" style={{ fontWeight: 800 }}>{fmt(totalFunded)}</p>
          <p className="text-slate-400 text-xs mt-1">of {fmt(totalTarget)} target</p>
        </div>
        <div className="bg-white rounded-2xl border border-slate-100 shadow-sm p-5">
          <p className="text-slate-400 text-xs mb-2" style={{ fontWeight: 500 }}>Overall Progress</p>
          <p className="text-blue-600 text-3xl" style={{ fontWeight: 800 }}>
            {totalTarget > 0 ? ((totalFunded / totalTarget) * 100).toFixed(1) : '0'}%
          </p>
          <div className="w-full bg-slate-100 rounded-full h-1.5 mt-2">
            <div className="h-1.5 rounded-full bg-blue-500 transition-all" style={{ width: `${Math.min(totalTarget > 0 ? (totalFunded / totalTarget) * 100 : 0, 100)}%` }} />
          </div>
        </div>
      </div>

      {/* Goal Cards */}
      {goals.length === 0 ? (
        <div className="bg-white rounded-2xl border border-dashed border-slate-200 p-16 text-center">
          <Target className="w-12 h-12 text-slate-300 mx-auto mb-4" />
          <p className="text-slate-500" style={{ fontWeight: 500 }}>No financial goals yet</p>
          <p className="text-slate-400 text-sm mt-1">Create a goal to start tracking your progress</p>
          <button onClick={() => setShowModal(true)} className="mt-4 px-4 py-2 bg-blue-600 text-white rounded-lg text-sm" style={{ fontWeight: 600 }}>Create First Goal</button>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {goals.map(goal => {
            const funded = getGoalFundedAmount(goal.id);
            const pct = goal.targetAmount > 0 ? (funded / goal.targetAmount) * 100 : 0;
            const remaining = Math.max(goal.targetAmount - funded, 0);
            const targetDate = new Date(goal.targetDate);
            const daysLeft = Math.ceil((targetDate.getTime() - Date.now()) / (1000 * 60 * 60 * 24));
            const goalAllocs = allocations.filter(a => a.goalId === goal.id);

            return (
              <div key={goal.id} className="bg-white rounded-2xl border border-slate-100 shadow-sm overflow-hidden">
                {/* Color stripe */}
                <div className="h-1.5" style={{ backgroundColor: goal.color }} />
                <div className="p-6">
                  <div className="flex items-start justify-between mb-5">
                    <div className="flex items-center gap-3 flex-1">
                      <div className="w-12 h-12 rounded-2xl flex items-center justify-center text-2xl" style={{ backgroundColor: goal.color + '18' }}>
                        {goal.icon}
                      </div>
                      <div>
                        <h3 className="text-slate-900 text-lg" style={{ fontWeight: 700 }}>{goal.name}</h3>
                        {goal.description && <p className="text-slate-400 text-sm">{goal.description}</p>}
                      </div>
                    </div>
                    <div className="flex items-center gap-3 ml-4">
                      <GoalRadialChart pct={pct} color={goal.color} />
                      <button
                        onClick={() => handleDeleteGoal(goal.id, goal.name)}
                        disabled={deletingId === goal.id}
                        className="w-8 h-8 rounded-lg flex items-center justify-center hover:bg-red-50 text-slate-400 hover:text-red-500 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                        title="Delete goal"
                      >
                        {deletingId === goal.id ? (
                          <div className="w-4 h-4 border-2 border-red-500 border-t-transparent rounded-full animate-spin"></div>
                        ) : (
                          <Trash2 className="w-4 h-4" />
                        )}
                      </button>
                    </div>
                  </div>

                  {/* Amounts */}
                  <div className="grid grid-cols-3 gap-4 mb-5">
                    <div>
                      <p className="text-slate-400 text-xs mb-1" style={{ fontWeight: 500 }}>Funded</p>
                      <p className="text-slate-900 text-base" style={{ fontWeight: 700, color: goal.color }}>{fmt(funded)}</p>
                    </div>
                    <div>
                      <p className="text-slate-400 text-xs mb-1" style={{ fontWeight: 500 }}>Target</p>
                      <p className="text-slate-900 text-base" style={{ fontWeight: 700 }}>{fmt(goal.targetAmount)}</p>
                    </div>
                    <div>
                      <p className="text-slate-400 text-xs mb-1" style={{ fontWeight: 500 }}>Remaining</p>
                      <p className="text-slate-600 text-base" style={{ fontWeight: 700 }}>{fmt(remaining)}</p>
                    </div>
                  </div>

                  {/* Progress bar */}
                  <div className="mb-5">
                    <div className="flex items-center justify-between mb-1.5">
                      <span className="text-slate-400 text-xs">Progress</span>
                      <span className="text-xs" style={{ fontWeight: 600, color: goal.color }}>{pct.toFixed(2)}%</span>
                    </div>
                    <div className="w-full bg-slate-100 rounded-full h-2.5 overflow-hidden">
                      <div
                        className="h-full rounded-full transition-all duration-500"
                        style={{ width: `${Math.min(pct, 100)}%`, backgroundColor: goal.color }}
                      />
                    </div>
                  </div>

                  {/* Footer info */}
                  <div className="flex items-center justify-between text-sm">
                    <div className="flex items-center gap-1.5 text-slate-500">
                      <Calendar className="w-3.5 h-3.5" />
                      <span>{targetDate.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })}</span>
                      {daysLeft > 0 ? (
                        <span className="text-slate-400">({daysLeft} days left)</span>
                      ) : (
                        <span className="text-red-400">(overdue)</span>
                      )}
                    </div>
                    <div className="flex items-center gap-1.5 text-slate-400">
                      <TrendingUp className="w-3.5 h-3.5" />
                      <span>{goalAllocs.length} allocation{goalAllocs.length !== 1 ? 's' : ''}</span>
                    </div>
                  </div>

                  {/* Allocation breakdown */}
                  {goalAllocs.length > 0 && (
                    <div className="mt-4 pt-4 border-t border-slate-50">
                      <p className="text-slate-400 text-xs mb-2" style={{ fontWeight: 500 }}>Funded by:</p>
                      <div className="flex flex-wrap gap-1.5">
                        {goalAllocs.map(alloc => {
                          const h = holdings.find(h => h.id === alloc.holdingId);
                          if (!h) return null;
                          return (
                            <span key={alloc.id} className="px-2.5 py-1 rounded-full text-xs" style={{ backgroundColor: goal.color + '12', color: goal.color, fontWeight: 600 }}>
                              {h.asset.ticker} ({alloc.percentage}%)
                            </span>
                          );
                        })}
                      </div>
                    </div>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Add Goal Modal */}
      {showModal && (
        <div className="fixed inset-0 bg-black/50 backdrop-blur-sm z-50 flex items-center justify-center p-4" onClick={() => setShowModal(false)}>
          <div className="bg-white rounded-2xl shadow-2xl w-full max-w-md max-h-[90vh] overflow-y-auto" onClick={e => e.stopPropagation()}>
            <div className="flex items-center justify-between px-6 py-5 border-b border-slate-100 sticky top-0 bg-white z-10">
              <h3 className="text-slate-900 text-lg" style={{ fontWeight: 700 }}>New Financial Goal</h3>
              <button onClick={() => setShowModal(false)} className="w-8 h-8 rounded-lg flex items-center justify-center hover:bg-slate-100 transition-colors text-slate-400">
                <X className="w-4 h-4" />
              </button>
            </div>
            <form onSubmit={handleSubmit} className="p-6 space-y-5">
              {formError && <div className="p-3 bg-red-50 border border-red-100 rounded-lg text-red-600 text-sm">{formError}</div>}

              <div>
                <label className="block text-sm text-slate-700 mb-1.5" style={{ fontWeight: 500 }}>Goal Name *</label>
                <input
                  type="text"
                  value={form.name}
                  onChange={e => setForm(p => ({ ...p, name: e.target.value }))}
                  placeholder="e.g. Retirement Fund, House Deposit"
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
                  placeholder="What is this goal for?"
                  className="w-full px-4 py-2.5 border border-slate-200 rounded-lg text-slate-900 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-500 text-sm"
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm text-slate-700 mb-1.5" style={{ fontWeight: 500 }}>Target Amount *</label>
                  <div className="relative">
                    <span className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 text-sm">$</span>
                    <input
                      type="number"
                      min="0"
                      value={form.targetAmount}
                      onChange={e => setForm(p => ({ ...p, targetAmount: e.target.value }))}
                      placeholder="50,000"
                      className="w-full pl-7 pr-4 py-2.5 border border-slate-200 rounded-lg text-slate-900 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-500 text-sm"
                    />
                  </div>
                </div>
                <div>
                  <label className="block text-sm text-slate-700 mb-1.5" style={{ fontWeight: 500 }}>Target Date *</label>
                  <input
                    type="date"
                    value={form.targetDate}
                    onChange={e => setForm(p => ({ ...p, targetDate: e.target.value }))}
                    className="w-full px-4 py-2.5 border border-slate-200 rounded-lg text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-500 text-sm"
                  />
                </div>
              </div>

              <div>
                <label className="block text-sm text-slate-700 mb-2" style={{ fontWeight: 500 }}>Icon</label>
                <div className="flex flex-wrap gap-2">
                  {GOAL_ICONS.map(icon => (
                    <button
                      key={icon}
                      type="button"
                      onClick={() => setForm(p => ({ ...p, icon }))}
                      className={`w-10 h-10 rounded-xl text-xl flex items-center justify-center transition-all ${form.icon === icon ? 'ring-2 ring-blue-500 bg-blue-50 scale-110' : 'bg-slate-50 hover:bg-slate-100'}`}
                    >
                      {icon}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <label className="block text-sm text-slate-700 mb-2" style={{ fontWeight: 500 }}>Color</label>
                <div className="flex gap-2 flex-wrap">
                  {GOAL_COLORS.map(c => (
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
                <button type="button" onClick={() => setShowModal(false)} disabled={isSubmitting} className="flex-1 py-2.5 border border-slate-200 rounded-lg text-slate-600 hover:bg-slate-50 text-sm transition-colors disabled:opacity-50" style={{ fontWeight: 500 }}>
                  Cancel
                </button>
                <button type="submit" disabled={isSubmitting} className="flex-1 py-2.5 bg-blue-600 hover:bg-blue-700 text-white rounded-lg text-sm transition-colors disabled:opacity-50 flex items-center justify-center gap-2" style={{ fontWeight: 600 }}>
                  {isSubmitting ? (
                    <>
                      <div className="w-3 h-3 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
                      Creating...
                    </>
                  ) : (
                    'Create Goal'
                  )}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

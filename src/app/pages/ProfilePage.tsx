import React, { useState } from 'react';
import { useAppContext } from '../context/AppContext';
import { User, Mail, Phone, Calendar, Edit3, Save, X, Briefcase, TrendingUp, DollarSign, Target, Shield, Bell } from 'lucide-react';

const fmt = (v: number) => v.toLocaleString('en-US', { style: 'currency', currency: 'USD', minimumFractionDigits: 2 });

export function ProfilePage() {
  const { currentUser, updateUser, portfolios, holdings, goals, getTotalValue, transactions, assets } = useAppContext();
  const [editing, setEditing] = useState(false);
  const [form, setForm] = useState({ name: currentUser.name, email: currentUser.email, phone: currentUser.phone });
  const [saved, setSaved] = useState(false);

  const totalValue = getTotalValue();
  const totalCost = holdings.reduce((s, h) => s + h.costBasis, 0);
  const totalGain = totalValue - totalCost;
  const totalGainPct = totalCost > 0 ? (totalGain / totalCost) * 100 : 0;

  const initials = currentUser.name.split(' ').map(n => n[0]).join('').toUpperCase().slice(0, 2);

  const handleSave = () => {
    updateUser({ name: form.name, email: form.email, phone: form.phone });
    setEditing(false);
    setSaved(true);
    setTimeout(() => setSaved(false), 3000);
  };

  const handleCancel = () => {
    setForm({ name: currentUser.name, email: currentUser.email, phone: currentUser.phone });
    setEditing(false);
  };

  const statsCards = [
    { icon: Briefcase,   label: 'Portfolios',     value: portfolios.length.toString(),    color: '#2563eb' },
    { icon: TrendingUp,  label: 'Holdings',        value: holdings.length.toString(),      color: '#059669' },
    { icon: DollarSign,  label: 'Total Value',     value: fmt(totalValue),                 color: '#7c3aed' },
    { icon: Target,      label: 'Active Goals',    value: goals.length.toString(),         color: '#d97706' },
  ];

  return (
    <div className="space-y-8 max-w-3xl">
      {/* Header */}
      <div>
        <h1 className="text-2xl text-slate-900" style={{ fontWeight: 700 }}>Profile & Settings</h1>
        <p className="text-slate-500 text-sm mt-1">Manage your account details and preferences</p>
      </div>

      {saved && (
        <div className="flex items-center gap-2 p-3 bg-emerald-50 border border-emerald-100 rounded-xl text-emerald-700 text-sm">
          <Save className="w-4 h-4" />
          Profile updated successfully!
        </div>
      )}

      {/* Profile Card */}
      <div className="bg-white rounded-2xl border border-slate-100 shadow-sm overflow-hidden">
        {/* Banner */}
        <div className="h-24 bg-gradient-to-r from-blue-600 to-violet-600" />
        <div className="px-6 pb-6">
          <div className="flex items-end justify-between -mt-10 mb-5">
            <div className="w-20 h-20 rounded-2xl bg-blue-600 border-4 border-white flex items-center justify-center shadow-lg">
              <span className="text-white text-2xl" style={{ fontWeight: 800 }}>{initials}</span>
            </div>
            <div className="pb-1">
              {!editing ? (
                <button
                  onClick={() => setEditing(true)}
                  className="flex items-center gap-2 px-4 py-2 border border-slate-200 rounded-lg text-slate-600 hover:bg-slate-50 text-sm transition-colors"
                  style={{ fontWeight: 500 }}
                >
                  <Edit3 className="w-3.5 h-3.5" /> Edit Profile
                </button>
              ) : (
                <div className="flex gap-2">
                  <button onClick={handleCancel} className="flex items-center gap-1.5 px-3 py-2 border border-slate-200 rounded-lg text-slate-500 hover:bg-slate-50 text-sm transition-colors" style={{ fontWeight: 500 }}>
                    <X className="w-3.5 h-3.5" /> Cancel
                  </button>
                  <button onClick={handleSave} className="flex items-center gap-1.5 px-3 py-2 bg-blue-600 text-white rounded-lg text-sm hover:bg-blue-700 transition-colors" style={{ fontWeight: 600 }}>
                    <Save className="w-3.5 h-3.5" /> Save Changes
                  </button>
                </div>
              )}
            </div>
          </div>

          {!editing ? (
            <div>
              <h2 className="text-slate-900 text-xl" style={{ fontWeight: 700 }}>{currentUser.name}</h2>
              <p className="text-slate-400 text-sm">@{currentUser.username}</p>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mt-5">
                <div className="flex items-center gap-2 text-slate-600 text-sm">
                  <Mail className="w-4 h-4 text-slate-400" />
                  <span>{currentUser.email}</span>
                </div>
                <div className="flex items-center gap-2 text-slate-600 text-sm">
                  <Phone className="w-4 h-4 text-slate-400" />
                  <span>{currentUser.phone || 'Not set'}</span>
                </div>
                <div className="flex items-center gap-2 text-slate-600 text-sm">
                  <Calendar className="w-4 h-4 text-slate-400" />
                  <span>Joined {new Date(currentUser.joinDate).toLocaleDateString('en-US', { month: 'long', year: 'numeric' })}</span>
                </div>
              </div>
            </div>
          ) : (
            <div className="space-y-4 mt-2">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm text-slate-700 mb-1.5" style={{ fontWeight: 500 }}>Full Name</label>
                  <input
                    type="text"
                    value={form.name}
                    onChange={e => setForm(p => ({ ...p, name: e.target.value }))}
                    className="w-full px-4 py-2.5 border border-slate-200 rounded-lg text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-500 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-sm text-slate-700 mb-1.5" style={{ fontWeight: 500 }}>Username</label>
                  <input
                    type="text"
                    value={currentUser.username}
                    disabled
                    className="w-full px-4 py-2.5 border border-slate-100 rounded-lg text-slate-400 bg-slate-50 text-sm cursor-not-allowed"
                  />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm text-slate-700 mb-1.5" style={{ fontWeight: 500 }}>Email Address</label>
                  <input
                    type="email"
                    value={form.email}
                    onChange={e => setForm(p => ({ ...p, email: e.target.value }))}
                    className="w-full px-4 py-2.5 border border-slate-200 rounded-lg text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-500 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-sm text-slate-700 mb-1.5" style={{ fontWeight: 500 }}>Phone Number</label>
                  <input
                    type="tel"
                    value={form.phone}
                    onChange={e => setForm(p => ({ ...p, phone: e.target.value }))}
                    placeholder="+1 (555) 000-0000"
                    className="w-full px-4 py-2.5 border border-slate-200 rounded-lg text-slate-900 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-500 text-sm"
                  />
                </div>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Portfolio Stats */}
      <div>
        <h2 className="text-slate-700 text-sm mb-4" style={{ fontWeight: 600 }}>Investment Summary</h2>
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          {statsCards.map(({ icon: Icon, label, value, color }) => (
            <div key={label} className="bg-white rounded-xl border border-slate-100 shadow-sm p-4">
              <div className="w-9 h-9 rounded-lg flex items-center justify-center mb-3" style={{ backgroundColor: color + '18' }}>
                <Icon className="w-4.5 h-4.5" style={{ color }} />
              </div>
              <p className="text-slate-900 text-lg" style={{ fontWeight: 700 }}>{value}</p>
              <p className="text-slate-400 text-xs mt-0.5">{label}</p>
            </div>
          ))}
        </div>
      </div>

      {/* Performance */}
      <div className="bg-white rounded-2xl border border-slate-100 shadow-sm p-6">
        <h2 className="text-slate-900 text-base mb-4" style={{ fontWeight: 600 }}>Portfolio Performance</h2>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-6">
          <div className="text-center p-4 bg-slate-50 rounded-xl">
            <p className="text-slate-400 text-xs mb-1" style={{ fontWeight: 500 }}>Total Invested</p>
            <p className="text-slate-900 text-xl" style={{ fontWeight: 700 }}>{fmt(totalCost)}</p>
          </div>
          <div className="text-center p-4 bg-slate-50 rounded-xl">
            <p className="text-slate-400 text-xs mb-1" style={{ fontWeight: 500 }}>Current Value</p>
            <p className="text-blue-600 text-xl" style={{ fontWeight: 700 }}>{fmt(totalValue)}</p>
          </div>
          <div className={`text-center p-4 rounded-xl ${totalGain >= 0 ? 'bg-emerald-50' : 'bg-red-50'}`}>
            <p className="text-slate-400 text-xs mb-1" style={{ fontWeight: 500 }}>Total Return</p>
            <p className={`text-xl ${totalGain >= 0 ? 'text-emerald-600' : 'text-red-600'}`} style={{ fontWeight: 700 }}>
              {totalGain >= 0 ? '+' : ''}{fmt(totalGain)}
            </p>
            <p className={`text-sm ${totalGain >= 0 ? 'text-emerald-500' : 'text-red-400'}`} style={{ fontWeight: 600 }}>
              {totalGainPct >= 0 ? '+' : ''}{totalGainPct.toFixed(2)}%
            </p>
          </div>
        </div>
      </div>

      {/* Settings */}
      <div className="bg-white rounded-2xl border border-slate-100 shadow-sm overflow-hidden">
        <div className="px-6 py-4 border-b border-slate-50">
          <h2 className="text-slate-900 text-base" style={{ fontWeight: 600 }}>Settings</h2>
        </div>
        {[
          { icon: Bell,   label: 'Email Notifications',       sub: 'Get alerts for price movements',         value: true },
          { icon: Shield, label: 'Two-Factor Authentication', sub: 'Extra security for your account',         value: false },
        ].map(({ icon: Icon, label, sub, value }) => (
          <div key={label} className="flex items-center justify-between px-6 py-4 border-b border-slate-50 last:border-b-0 hover:bg-slate-50/50 transition-colors">
            <div className="flex items-center gap-3">
              <div className="w-8 h-8 rounded-lg bg-slate-100 flex items-center justify-center">
                <Icon className="w-4 h-4 text-slate-500" />
              </div>
              <div>
                <p className="text-slate-800 text-sm" style={{ fontWeight: 500 }}>{label}</p>
                <p className="text-slate-400 text-xs">{sub}</p>
              </div>
            </div>
            <div className={`w-10 h-6 rounded-full transition-colors cursor-pointer relative ${value ? 'bg-blue-600' : 'bg-slate-200'}`}>
              <div className={`absolute top-1 w-4 h-4 rounded-full bg-white shadow-sm transition-transform ${value ? 'translate-x-5' : 'translate-x-1'}`} />
            </div>
          </div>
        ))}
      </div>

      {/* Recent activity */}
      <div className="bg-white rounded-2xl border border-slate-100 shadow-sm overflow-hidden">
        <div className="px-6 py-4 border-b border-slate-50 flex items-center justify-between">
          <h2 className="text-slate-900 text-base" style={{ fontWeight: 600 }}>Recent Activity</h2>
          <span className="text-slate-400 text-xs">{transactions.length} total transactions</span>
        </div>
        <div className="divide-y divide-slate-50">
          {transactions.slice(-5).reverse().map(tx => {
            const asset = assets.find(a => a.id === tx.assetId);
            const portfolio = portfolios.find(p => p.id === tx.portfolioId);
            return (
              <div key={tx.id} className="flex items-center gap-3 px-6 py-3.5">
                <div className={`w-2 h-2 rounded-full flex-shrink-0 ${tx.type === 'buy' ? 'bg-emerald-400' : 'bg-red-400'}`} />
                <div className="flex-1 min-w-0">
                  <p className="text-slate-800 text-sm" style={{ fontWeight: 500 }}>
                    {tx.type === 'buy' ? 'Bought' : 'Sold'} {tx.quantity}x {asset?.ticker}
                  </p>
                  <p className="text-slate-400 text-xs">{portfolio?.name} · {new Date(tx.date).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })}</p>
                </div>
                <span className="text-slate-600 text-sm" style={{ fontWeight: 600 }}>
                  {fmt(tx.quantity * tx.price)}
                </span>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
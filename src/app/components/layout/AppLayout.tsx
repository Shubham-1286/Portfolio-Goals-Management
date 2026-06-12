import React from 'react';
import { NavLink, Outlet } from 'react-router';
import { LayoutDashboard, Briefcase, Receipt, Target, ArrowRightLeft, User, LogOut, BarChart3 } from 'lucide-react';
import { useAppContext } from '../../context/AppContext';

export function AppLayout() {
  const { user, setUser } = useAppContext();

  const navItems = [
    { to: '/', icon: LayoutDashboard, label: 'Dashboard' },
    { to: '/transactions', icon: Receipt, label: 'Transactions' },
    { to: '/goals', icon: Target, label: 'Financial Goals' },
    { to: '/allocations', icon: ArrowRightLeft, label: 'Fund Goals' },
    { to: '/analytics', icon: BarChart3, label: 'Analytics' },
    { to: '/profile', icon: User, label: 'Profile' },
  ];

  if (!user) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-50">
         <div className="text-center">
            <h2 className="text-2xl font-bold text-slate-900 mb-4">Please log in</h2>
            {/* Simple mock login */}
            <button 
              onClick={() => setUser({ id: 'u1', name: 'Alex Investor', email: 'alex@example.com', phone: '555-0192' })}
              className="px-4 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700"
            >
              Sign In to Portfolio Tracker
            </button>
         </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen flex bg-slate-50 text-slate-900">
      {/* Sidebar */}
      <aside className="w-64 bg-white border-r border-slate-200 flex-col hidden md:flex">
        <div className="p-6">
          <h1 className="text-2xl font-bold text-blue-600 flex items-center gap-2">
            <Briefcase className="w-6 h-6" />
            WealthSync
          </h1>
        </div>
        
        <nav className="flex-1 px-4 space-y-1 mt-6">
          {navItems.map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              className={({ isActive }) =>
                `flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-colors ${
                  isActive
                    ? 'bg-blue-50 text-blue-700'
                    : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
                }`
              }
            >
              <item.icon className="w-5 h-5" />
              {item.label}
            </NavLink>
          ))}
        </nav>

        <div className="p-4 border-t border-slate-200">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="w-9 h-9 rounded-full bg-blue-100 text-blue-600 flex items-center justify-center font-bold">
                {user.name.charAt(0)}
              </div>
              <div className="text-sm">
                <p className="font-medium text-slate-900">{user.name}</p>
              </div>
            </div>
            <button onClick={() => setUser(null)} className="text-slate-400 hover:text-red-500 transition-colors">
              <LogOut className="w-5 h-5" />
            </button>
          </div>
        </div>
      </aside>

      {/* Main Content */}
      <main className="flex-1 flex flex-col h-screen overflow-hidden">
        <header className="h-16 bg-white border-b border-slate-200 flex items-center px-8 md:hidden">
            <h1 className="text-xl font-bold text-blue-600">WealthSync</h1>
        </header>
        <div className="flex-1 overflow-auto p-8">
          <div className="max-w-6xl mx-auto">
            <Outlet />
          </div>
        </div>
      </main>
    </div>
  );
}

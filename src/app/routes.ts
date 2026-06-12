import { createBrowserRouter } from 'react-router';
import { Layout } from './components/Layout';
import { AuthPage } from './pages/AuthPage';
import { DashboardPage } from './pages/DashboardPage';
import { PortfolioDetailPage } from './pages/PortfolioDetailPage';
import { TransactionsPage } from './pages/TransactionsPage';
import { GoalsPage } from './pages/GoalsPage';
import { AllocationsPage } from './pages/AllocationsPage';
import { ProfilePage } from './pages/ProfilePage';
import { AnalyticsPage } from './pages/AnalyticsPage';

export const router = createBrowserRouter([
  {
    path: '/login',
    Component: AuthPage,
  },
  {
    path: '/',
    Component: Layout,
    children: [
      { index: true, Component: DashboardPage },
      { path: 'portfolio/:id', Component: PortfolioDetailPage },
      { path: 'transactions', Component: TransactionsPage },
      { path: 'goals', Component: GoalsPage },
      { path: 'allocations', Component: AllocationsPage },
      { path: 'analytics', Component: AnalyticsPage },
      { path: 'profile', Component: ProfilePage },
    ],
  },
]);

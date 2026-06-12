// This is an example of how to modify AppContext.tsx to use the API
// Instead of mock data, it fetches from backend

import React, { createContext, useContext, useState, useMemo, ReactNode, useEffect } from 'react';
import {
  portfolioAPI,
  transactionAPI,
  goalAPI,
  allocationAPI,
  assetAPI,
} from '../../api/resources';
import { authAPI } from '../../api/auth';
import { apiClient } from '../../api/client';

// ==================== TYPES (same as before) ====================
export type User = {
  id: string;
  username: string;
  name: string;
  email: string;
  phone: string;
  joinDate: string;
};

export type Asset = {
  id: string;
  ticker: string;
  name: string;
  currentPrice: number;
  sector: string;
  dayChange: number;
  dayChangePercent: number;
};

export type Portfolio = {
  id: string;
  name: string;
  description?: string;
  color: string;
  createdAt: string;
};

export type Transaction = {
  id: string;
  portfolioId: string;
  assetId: string;
  type: 'buy' | 'sell';
  quantity: number;
  price: number;
  costBasis?: number;
  gainLoss?: number;
  date: string;
  notes?: string;
};

export type Goal = {
  id: string;
  name: string;
  targetAmount: number;
  targetDate: string;
  description?: string;
  color: string;
  icon: string;
  status?: 'active' | 'completed' | 'failed';
  createdAt?: string;
  updatedAt?: string;
};

export type Allocation = {
  id: string;
  holdingId: string;
  goalId: string;
  percentage: number;
};

export type Holding = {
  id: string;
  portfolioId: string;
  asset: Asset;
  totalQuantity: number;
  averageBuyPrice: number;
  currentValue: number;
  costBasis: number;
  gainLoss: number;
  gainLossPercent: number;
};

// ==================== CONTEXT ====================
interface AppContextType {
  // Auth
  isAuthenticated: boolean;
  currentUser: User | null;
  login: (username: string, password: string) => Promise<boolean>;
  register: (username: string, name: string, email: string, phone: string, password: string) => Promise<boolean>;
  logout: () => void;
  updateUser: (data: Partial<User>) => void;

  // Data
  portfolios: Portfolio[];
  assets: Asset[];
  transactions: Transaction[];
  goals: Goal[];
  allocations: Allocation[];

  // Derived
  holdings: Holding[];
  getPortfolioHoldings: (portfolioId: string) => Holding[];
  getPortfolioValue: (portfolioId: string) => number;
  getTotalValue: () => number;
  getGoalFundedAmount: (goalId: string) => number;
  getHoldingTotalAllocated: (holdingId: string) => number;

  // Actions
  addPortfolio: (name: string, description: string, color: string) => Promise<void>;
  addTransaction: (t: Omit<Transaction, 'id'>) => Promise<void>;
  addGoal: (g: Omit<Goal, 'id'>) => Promise<void>;
  updateGoal: (id: string, data: Partial<Goal>) => Promise<void>;
  deleteGoal: (id: string) => Promise<void>;
  updateAllocation: (holdingId: string, goalId: string, percentage: number) => Promise<void>;

  // Loading/Error states
  loading: boolean;
  error: string | null;
  refetch: () => Promise<void>;
}

const AppContext = createContext<AppContextType | undefined>(undefined);

export const AppProvider = ({ children }: { children: ReactNode }) => {
  // Auth state
  const [isAuthenticated, setIsAuthenticated] = useState(
    () => !!localStorage.getItem('authToken')
  );
  const [currentUser, setCurrentUser] = useState<User | null>(null);

  // Data state - now will be fetched from API
  const [portfolios, setPortfolios] = useState<Portfolio[]>([]);
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [goals, setGoals] = useState<Goal[]>([]);
  const [allocations, setAllocations] = useState<Allocation[]>([]);
  const [assets, setAssets] = useState<Asset[]>([]);

  // Loading/Error state
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Load all data when authenticated
  useEffect(() => {
    if (isAuthenticated) {
      refetch();
    }
  }, [isAuthenticated]);

  const refetch = async () => {
    try {
      setLoading(true);
      setError(null);

      // Fetch current user and all data in parallel
      const currentUserData = await authAPI.getCurrentUser();
      setCurrentUser(currentUserData);

      const [portfoliosData, transactionsData, goalsData, allocationsData, assetsData] =
        await Promise.all([
          portfolioAPI.getAll(),
          transactionAPI.getAll(),
          goalAPI.getAll(),
          allocationAPI.getAll(),
          assetAPI.getAll(),
        ]);

      setPortfolios(portfoliosData);
      setTransactions(transactionsData);
      setGoals(goalsData.data || goalsData);
      setAllocations(allocationsData);
      setAssets(assetsData);
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Failed to load data';
      setError(message);
      console.error('Data load error:', err);
    } finally {
      setLoading(false);
    }
  };

  const logout = () => {
    setIsAuthenticated(false);
    setCurrentUser(null);
    apiClient.clearToken();
    localStorage.removeItem('authToken');
  };

  const login = async (username: string, password: string) => {
    try {
      const resp = await authAPI.login(username, password);
      apiClient.setToken(resp.token);
      setCurrentUser(resp.user);
      setIsAuthenticated(true);
      return true;
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Login failed';
      setError(message);
      throw new Error(message);
    }
  };

  const register = async (
    username: string,
    name: string,
    email: string,
    phone: string,
    password: string
  ) => {
    try {
      const resp = await authAPI.register({ username, name, email, phone, password });
      apiClient.setToken(resp.token);
      setCurrentUser(resp.user);
      setIsAuthenticated(true);
      return true;
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Registration failed';
      setError(message);
      throw new Error(message);
    }
  };

  const updateUser = (data: Partial<User>) => {
    setCurrentUser(prev => (prev ? { ...prev, ...data } : null));
  };

  const addPortfolio = async (name: string, description: string, color: string) => {
    try {
      const newPortfolio = await portfolioAPI.create({ name, description, color });
      setPortfolios(prev => [...prev, newPortfolio]);
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Failed to create portfolio';
      setError(message);
      throw err;
    }
  };

  const addTransaction = async (t: Omit<Transaction, 'id'>) => {
    try {
      const newTransaction = await transactionAPI.create(t);
      setTransactions(prev => [...prev, newTransaction]);
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Failed to add transaction';
      setError(message);
      throw err;
    }
  };

  const addGoal = async (g: Omit<Goal, 'id'>) => {
    try {
      const response = await goalAPI.create(g);
      const newGoal = response;
      setGoals(prev => [...prev, newGoal]);
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Failed to create goal';
      setError(message);
      throw err;
    }
  };

  const updateGoal = async (id: string, data: Partial<Goal>) => {
    try {
      const response = await goalAPI.update(id, data);
      const updatedGoal = response;
      setGoals(prev => prev.map(g => g.id === id ? updatedGoal : g));
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Failed to update goal';
      setError(message);
      throw err;
    }
  };

  const deleteGoal = async (id: string) => {
    try {
      await goalAPI.delete(id);
      setGoals(prev => prev.filter(g => g.id !== id));
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Failed to delete goal';
      setError(message);
      throw err;
    }
  };

  const updateAllocation = async (
    holdingId: string,
    goalId: string,
    percentage: number
  ) => {
    try {
      const existing = allocations.find(
        a => a.holdingId === holdingId && a.goalId === goalId
      );

      if (existing) {
        if (percentage === 0) {
          await allocationAPI.delete(existing.id);
          setAllocations(prev => prev.filter(a => a.id !== existing.id));
        } else {
          const updated = await allocationAPI.update(existing.id, percentage);
          setAllocations(prev =>
            prev.map(a => a.id === existing.id ? updated : a)
          );
        }
      } else if (percentage > 0) {
        const newAlloc = await allocationAPI.create({
          holdingId,
          goalId,
          percentage,
        });
        setAllocations(prev => [...prev, newAlloc]);
      }
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Failed to update allocation';
      setError(message);
      throw err;
    }
  };

  // Compute holdings from transactions (same as before)
  const holdings = useMemo((): Holding[] => {
    const map = new Map<string, {
      id: string;
      portfolioId: string;
      asset: Asset;
              setGoals(goalsData);
      buyValue: number;
      sellQty: number;
    }>();

    transactions.forEach(t => {
      const asset = assets.find(a => a.id === t.assetId);
      if (!asset) return;

      const hid = `${t.portfolioId}_${t.assetId}`;
      if (!map.has(hid)) {
        map.set(hid, {
          id: hid,
          portfolioId: t.portfolioId,
          asset,
          buyQty: 0,
          buyValue: 0,
          sellQty: 0,
        });
      }

      const h = map.get(hid)!;
      if (t.type === 'buy') {
        h.buyQty += t.quantity;
        h.buyValue += t.quantity * t.price;
      } else {
        h.sellQty += t.quantity;
      }
    });

    const result: Holding[] = [];
    map.forEach(h => {
      const netQty = h.buyQty - h.sellQty;
      if (netQty <= 0) return;

      const avgBuyPrice = h.buyQty > 0 ? h.buyValue / h.buyQty : 0;
      const currentValue = netQty * h.asset.currentPrice;
      const costBasis = netQty * avgBuyPrice;
      const gainLoss = currentValue - costBasis;

      result.push({
        id: h.id,
        portfolioId: h.portfolioId,
        asset: h.asset,
        totalQuantity: netQty,
        averageBuyPrice: avgBuyPrice,
        currentValue,
        costBasis,
        gainLoss,
        gainLossPercent: costBasis > 0 ? (gainLoss / costBasis) * 100 : 0,
      });
    });

    return result;
  }, [transactions, assets]);

  const getPortfolioHoldings = (portfolioId: string) =>
    holdings.filter(h => h.portfolioId === portfolioId);

  const getPortfolioValue = (portfolioId: string) =>
    getPortfolioHoldings(portfolioId).reduce((s, h) => s + h.currentValue, 0);

  const getTotalValue = () =>
    holdings.reduce((s, h) => s + h.currentValue, 0);

  const getGoalFundedAmount = (goalId: string): number =>
    allocations
      .filter(a => a.goalId === goalId)
      .reduce((sum, a) => {
        const h = holdings.find(h => h.id === a.holdingId);
        return sum + (h ? (h.currentValue * a.percentage) / 100 : 0);
      }, 0);

  const getHoldingTotalAllocated = (holdingId: string): number =>
    allocations
      .filter(a => a.holdingId === holdingId)
      .reduce((s, a) => s + a.percentage, 0);

  return (
    <AppContext.Provider value={{
      isAuthenticated,
      currentUser,
      login,
      register,
      logout,
      updateUser,
      portfolios,
      assets,
      transactions,
      goals,
      allocations,
      holdings,
      getPortfolioHoldings,
      getPortfolioValue,
      getTotalValue,
      getGoalFundedAmount,
      getHoldingTotalAllocated,
      addPortfolio,
      addTransaction,
      addGoal,
      updateGoal,
      deleteGoal,
      updateAllocation,
      loading,
      error,
      refetch,
    }}>
      {children}
    </AppContext.Provider>
  );
};

export const useAppContext = () => {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error('useAppContext must be used within AppProvider');
  return ctx;
};

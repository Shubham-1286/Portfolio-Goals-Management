import { apiClient } from './client';
import { Portfolio, Transaction, Goal, Allocation, Asset, Holding } from '../context/AppContext';

// Portfolios
export const portfolioAPI = {
  getAll: () =>
    apiClient.get<Portfolio[]>('/portfolios'),

  getById: (id: string) =>
    apiClient.get<Portfolio>(`/portfolios/${id}`),

  create: (data: Omit<Portfolio, 'id' | 'createdAt'>) =>
    apiClient.post<Portfolio>('/portfolios', data),

  update: (id: string, data: Partial<Portfolio>) =>
    apiClient.put<Portfolio>(`/portfolios/${id}`, data),

  delete: (id: string) =>
    apiClient.delete(`/portfolios/${id}`),

  getHoldings: (id: string) =>
    apiClient.get<Holding[]>(`/portfolios/${id}/holdings`),

  getValue: (id: string) =>
    apiClient.get<{ value: number }>(`/portfolios/${id}/value`),
};

// Transactions
export const transactionAPI = {
  getAll: () =>
    apiClient.get<Transaction[]>('/transactions'),

  getByPortfolio: (portfolioId: string) =>
    apiClient.get<Transaction[]>(`/transactions?portfolioId=${portfolioId}`),

  create: (data: Omit<Transaction, 'id'>) =>
    apiClient.post<Transaction>('/transactions', data),

  update: (id: string, data: Partial<Transaction>) =>
    apiClient.put<Transaction>(`/transactions/${id}`, data),

  delete: (id: string) =>
    apiClient.delete(`/transactions/${id}`),

  advancedSearch: (params: { ticker?: string; type?: string; minDate?: string; maxDate?: string }) => {
    const query = new URLSearchParams();
    if (params.ticker) query.append('ticker', params.ticker);
    if (params.type) query.append('type', params.type);
    if (params.minDate) query.append('minDate', params.minDate);
    if (params.maxDate) query.append('maxDate', params.maxDate);
    return apiClient.get<Transaction[]>(`/transactions/advanced-search?${query.toString()}`);
  },

  exportAsJSON: (portfolioId?: string) => {
    const url = portfolioId ? `/export/transactions-csv?portfolioId=${portfolioId}` : '/export/transactions-csv';
    return apiClient.get(`${url}`);
  },
};

// Assets
export const assetAPI = {
  getAll: () =>
    apiClient.get<Asset[]>('/assets'),

  getById: (id: string) =>
    apiClient.get<Asset>(`/assets/${id}`),

  search: (query: string) =>
    apiClient.get<Asset[]>(`/assets/search?q=${query}`),
};

// Goals
export const goalAPI = {
  getAll: (status?: string) => {
    const url = status ? `/goals?status=${status}` : '/goals';
    return apiClient.get<any>(`${url}`);
  },

  getById: (id: string) =>
    apiClient.get<Goal>(`/goals/${id}`),

  create: (data: Omit<Goal, 'id'>) =>
    apiClient.post<Goal>('/goals', data),

  update: (id: string, data: Partial<Goal>) =>
    apiClient.put<Goal>(`/goals/${id}`, data),

  updateStatus: (id: string, status: 'active' | 'completed' | 'failed') =>
    apiClient.put<Goal>(`/goals/${id}/status`, { status }),

  delete: (id: string) =>
    apiClient.delete(`/goals/${id}`),

  getProgress: (id: string) =>
    apiClient.get<{ funded: number; target: number }>(`/goals/${id}/progress`),
};

// Allocations
export const allocationAPI = {
  getAll: () =>
    apiClient.get<Allocation[]>('/allocations'),

  create: (data: Omit<Allocation, 'id'>) =>
    apiClient.post<Allocation>('/allocations', data),

  update: (id: string, percentage: number) =>
    apiClient.put<Allocation>(`/allocations/${id}`, { percentage }),

  delete: (id: string) =>
    apiClient.delete(`/allocations/${id}`),
};

// Analytics
export const analyticsAPI = {
  getPortfolioPerformance: () =>
    apiClient.get<any>('/analytics/portfolio-performance'),

  getTopAssets: (limit?: number) =>
    apiClient.get<any>(`/analytics/top-assets${limit ? `?limit=${limit}` : ''}`),

  getSectorAllocation: () =>
    apiClient.get<any>('/analytics/sector-allocation'),
};

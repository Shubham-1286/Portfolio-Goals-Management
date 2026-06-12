// Utility functions for the application

// ==================== FORMATTING ====================

export const fmt = (value: number | undefined | null): string => {
  if (value === undefined || value === null) return '$0.00';
  return value.toLocaleString('en-US', { 
    style: 'currency', 
    currency: 'USD', 
    minimumFractionDigits: 2 
  });
};

export const fmtPct = (value: number): string => {
  return `${value >= 0 ? '+' : ''}${value.toFixed(2)}%`;
};

export const fmtNumber = (value: number | undefined): string => {
  if (value === undefined || value === null) return '0';
  return value.toLocaleString('en-US', { maximumFractionDigits: 4 });
};

export const fmtCompact = (value: number): string => {
  if (value >= 1_000_000) return `$${(value / 1_000_000).toFixed(1)}M`;
  if (value >= 1_000) return `$${(value / 1_000).toFixed(1)}K`;
  return fmt(value);
};

export const fmtDate = (date: string | Date): string => {
  const d = typeof date === 'string' ? new Date(date) : date;
  return d.toLocaleDateString('en-US', { year: 'numeric', month: 'short', day: 'numeric' });
};

export const fmtDatetime = (date: string | Date): string => {
  const d = typeof date === 'string' ? new Date(date) : date;
  return d.toLocaleDateString('en-US', { 
    year: 'numeric', 
    month: 'short', 
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit'
  });
};

// ==================== VALIDATION ====================

export const isValidEmail = (email: string): boolean => {
  const pattern = /^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$/;
  return pattern.test(email);
};

export const isValidPassword = (password: string): boolean => {
  return password.length >= 6;
};

export const isValidUsername = (username: string): boolean => {
  return username.length >= 3 && /^[a-zA-Z0-9_-]+$/.test(username);
};

// ==================== ARRAY/OBJECT UTILITIES ====================

export const groupBy = <T, K extends string | number>(array: T[], getKey: (item: T) => K): Record<K, T[]> => {
  return array.reduce((acc, item) => {
    const key = getKey(item);
    if (!acc[key]) acc[key] = [];
    acc[key].push(item);
    return acc;
  }, {} as Record<K, T[]>);
};

export const sortBy = <T>(array: T[], getKey: (item: T) => any, direction: 'asc' | 'desc' = 'asc'): T[] => {
  return [...array].sort((a, b) => {
    const keyA = getKey(a);
    const keyB = getKey(b);
    if (keyA < keyB) return direction === 'asc' ? -1 : 1;
    if (keyA > keyB) return direction === 'asc' ? 1 : -1;
    return 0;
  });
};

export const sumBy = <T>(array: T[], getKey: (item: T) => number): number => {
  return array.reduce((sum, item) => sum + getKey(item), 0);
};

export const averageBy = <T>(array: T[], getKey: (item: T) => number): number => {
  if (array.length === 0) return 0;
  return sumBy(array, getKey) / array.length;
};

// ==================== STORAGE ====================

export const getLocalStorage = <T>(key: string, defaultValue: T): T => {
  try {
    const item = localStorage.getItem(key);
    return item ? JSON.parse(item) : defaultValue;
  } catch {
    return defaultValue;
  }
};

export const setLocalStorage = <T>(key: string, value: T): void => {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch (e) {
    console.error('Failed to save to localStorage:', e);
  }
};

// ==================== PERFORMANCE ====================

export const debounce = <T extends (...args: any[]) => any>(
  func: T,
  delay: number
): ((...args: Parameters<T>) => void) => {
  let timeoutId: NodeJS.Timeout;
  return (...args: Parameters<T>) => {
    clearTimeout(timeoutId);
    timeoutId = setTimeout(() => func(...args), delay);
  };
};

export const throttle = <T extends (...args: any[]) => any>(
  func: T,
  limit: number
): ((...args: Parameters<T>) => void) => {
  let lastRun = 0;
  return (...args: Parameters<T>) => {
    const now = Date.now();
    if (now - lastRun >= limit) {
      func(...args);
      lastRun = now;
    }
  };
};

// ==================== EXPORT ====================

export const downloadJSON = (data: any, filename: string): void => {
  const json = JSON.stringify(data, null, 2);
  const blob = new Blob([json], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
};

export const downloadCSV = (data: any[], filename: string): void => {
  const headers = Object.keys(data[0] || {});
  const rows = data.map(row => headers.map(h => JSON.stringify(row[h])).join(','));
  const csv = [headers.join(','), ...rows].join('\n');
  const blob = new Blob([csv], { type: 'text/csv' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
};

// ==================== NOTIFICATIONS ====================

export interface NotificationOptions {
  duration?: number;
  type?: 'success' | 'error' | 'info' | 'warning';
}

let notificationCallbacks: ((msg: string, options: NotificationOptions) => void)[] = [];

export const subscribeToNotifications = (callback: (msg: string, options: NotificationOptions) => void) => {
  notificationCallbacks.push(callback);
  return () => {
    notificationCallbacks = notificationCallbacks.filter(cb => cb !== callback);
  };
};

export const notify = (message: string, options: NotificationOptions = {}) => {
  const { duration = 3000, type = 'info' } = options;
  notificationCallbacks.forEach(callback => callback(message, { ...options, duration, type }));
};

export const notifySuccess = (message: string, duration?: number) => notify(message, { type: 'success', duration });
export const notifyError = (message: string, duration?: number) => notify(message, { type: 'error', duration: duration || 5000 });
export const notifyWarning = (message: string, duration?: number) => notify(message, { type: 'warning', duration });
export const notifyInfo = (message: string, duration?: number) => notify(message, { type: 'info', duration });

// ==================== CALCULATIONS ====================

export const calculateROI = (currentValue: number, investedAmount: number): number => {
  if (investedAmount === 0) return 0;
  return ((currentValue - investedAmount) / investedAmount) * 100;
};

export const calculateCAGR = (startValue: number, endValue: number, years: number): number => {
  if (startValue === 0 || years === 0) return 0;
  return (Math.pow(endValue / startValue, 1 / years) - 1) * 100;
};

export const calculateDiversificationScore = (holdings: any[]): number => {
  if (holdings.length === 0) return 0;
  const totalValue = sumBy(holdings, h => h.currentValue);
  if (totalValue === 0) return 0;
  
  const weights = holdings.map(h => (h.currentValue / totalValue) ** 2);
  const herfindahl = sumBy(weights);
  return (1 - herfindahl) * 100;
};

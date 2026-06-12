// Centralized API client for all backend requests
const API_BASE_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000/api';

export interface APIResponse<T> {
  success?: boolean;
  data?: T;
  error?: string;
  message?: string;
}

export interface APIError {
  status: number;
  error: string;
  message: string;
}

export class APIClient {
  private token: string | null = localStorage.getItem('authToken');
  private requestQueue: Promise<any> = Promise.resolve();
  private retryAttempts = 3;
  private retryDelay = 1000;

  private headers(): HeadersInit {
    return {
      'Content-Type': 'application/json',
      ...(this.token && { Authorization: `Bearer ${this.token}` }),
    };
  }

  private async parseError(res: Response): Promise<APIError> {
    try {
      const data = await res.json();
      const errorText = data.error || data.message || `Request failed with status ${res.status}`;
      return {
        status: res.status,
        error: errorText,
        message: errorText,
      };
    } catch {
      return {
        status: res.status,
        error: 'Unknown error',
        message: `Request failed with status ${res.status}`,
      };
    }
  }

  private async sleep(ms: number): Promise<void> {
    return new Promise(resolve => setTimeout(resolve, ms));
  }

  private async retryRequest<T>(fn: () => Promise<T>): Promise<T> {
    for (let i = 0; i < this.retryAttempts; i++) {
      try {
        return await fn();
      } catch (error) {
        if (i === this.retryAttempts - 1) throw error;
        await this.sleep(this.retryDelay * Math.pow(2, i));
      }
    }
    throw new Error('Max retries exceeded');
  }

  async get<T>(endpoint: string): Promise<T> {
    return this.retryRequest(async () => {
      const res = await fetch(`${API_BASE_URL}${endpoint}`, {
        headers: this.headers(),
      });
      if (!res.ok) {
        const err = await this.parseError(res);
        throw new Error(err.message);
      }
      return res.json();
    });
  }

  async post<T>(endpoint: string, body: unknown): Promise<T> {
    return this.retryRequest(async () => {
      const res = await fetch(`${API_BASE_URL}${endpoint}`, {
        method: 'POST',
        headers: this.headers(),
        body: JSON.stringify(body),
      });
      if (!res.ok) {
        const err = await this.parseError(res);
        throw new Error(err.message);
      }
      return res.json();
    });
  }

  async put<T>(endpoint: string, body: unknown): Promise<T> {
    return this.retryRequest(async () => {
      const res = await fetch(`${API_BASE_URL}${endpoint}`, {
        method: 'PUT',
        headers: this.headers(),
        body: JSON.stringify(body),
      });
      if (!res.ok) {
        const err = await this.parseError(res);
        throw new Error(err.message);
      }
      return res.json();
    });
  }

  async delete<T>(endpoint: string): Promise<T> {
    return this.retryRequest(async () => {
      const res = await fetch(`${API_BASE_URL}${endpoint}`, {
        method: 'DELETE',
        headers: this.headers(),
      });
      if (!res.ok) {
        const err = await this.parseError(res);
        throw new Error(err.message);
      }
      return res.json();
    });
  }

  setToken(token: string) {
    this.token = token;
    localStorage.setItem('authToken', token);
  }

  clearToken() {
    this.token = null;
    localStorage.removeItem('authToken');
  }
}

export const apiClient = new APIClient();

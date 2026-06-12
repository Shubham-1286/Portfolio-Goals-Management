import { apiClient } from './client';
import { User } from '../context/AppContext';

export interface LoginResponse {
  token: string;
  user: User;
}

export interface RegisterPayload {
  username: string;
  name: string;
  email: string;
  phone: string;
  password: string;
}

export const authAPI = {
  login: (username: string, password: string) =>
    apiClient.post<LoginResponse>('/auth/login', { username, password }),

  register: (data: RegisterPayload) =>
    apiClient.post<LoginResponse>('/auth/register', data),

  logout: () => apiClient.post('/auth/logout', {}),

  getCurrentUser: () =>
    apiClient.get<User>('/auth/me'),

  updateProfile: (data: Partial<User>) =>
    apiClient.put<User>('/auth/profile', data),
};

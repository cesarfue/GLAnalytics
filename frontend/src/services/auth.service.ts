import api from './api';
import { LoginCredentials, LoginResponse, SetPasswordData } from '../types';

export const authService = {
  login: async (credentials: LoginCredentials): Promise<LoginResponse> => {
    const response = await api.post<LoginResponse>('/auth/login', credentials);
    return response.data;
  },

  setPassword: async (userId: number, data: SetPasswordData): Promise<LoginResponse> => {
    const response = await api.post<LoginResponse>(`/auth/set-password/${userId}`, data);
    return response.data;
  },

  logout: () => {
    localStorage.removeItem('token');
    localStorage.removeItem('user');
  },

  getCurrentUser: () => {
    const userStr = localStorage.getItem('user');
    return userStr ? JSON.parse(userStr) : null;
  },

  isAuthenticated: () => {
    return !!localStorage.getItem('token');
  },
};

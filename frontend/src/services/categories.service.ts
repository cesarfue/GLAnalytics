import api from './api';
import { Category } from '../types';

export const categoriesService = {
  async getAll(): Promise<Category[]> {
    const response = await api.get('/categories');
    return response.data;
  },

  async getById(id: number): Promise<Category> {
    const response = await api.get(`/categories/${id}`);
    return response.data;
  },

  async create(data: { code: string; label: string; type: 'expense' | 'revenue' }): Promise<Category> {
    const response = await api.post('/categories', data);
    return response.data;
  },

  async update(id: number, data: Partial<Category>): Promise<Category> {
    const response = await api.patch(`/categories/${id}`, data);
    return response.data;
  },

  async delete(id: number): Promise<void> {
    await api.delete(`/categories/${id}`);
  },
};

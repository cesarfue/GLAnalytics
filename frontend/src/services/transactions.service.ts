import api from './api';
import { Transaction, CreateTransactionDto, UpdateTransactionDto } from '../types';

export const transactionsService = {
  async getAll(): Promise<Transaction[]> {
    const response = await api.get('/transactions');
    return response.data;
  },

  async getById(id: number): Promise<Transaction> {
    const response = await api.get(`/transactions/${id}`);
    return response.data;
  },

  async create(data: CreateTransactionDto): Promise<Transaction> {
    const response = await api.post('/transactions', data);
    return response.data;
  },

  async update(id: number, data: UpdateTransactionDto): Promise<Transaction> {
    const response = await api.patch(`/transactions/${id}`, data);
    return response.data;
  },

  async delete(id: number): Promise<void> {
    await api.delete(`/transactions/${id}`);
  },
};

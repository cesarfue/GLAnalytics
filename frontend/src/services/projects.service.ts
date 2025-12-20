import api from './api';
import { Project } from '../types';

export const projectsService = {
  async getAll(): Promise<Project[]> {
    const response = await api.get('/projects');
    return response.data;
  },

  async getById(id: number): Promise<Project> {
    const response = await api.get(`/projects/${id}`);
    return response.data;
  },

  async create(data: { name: string; year: number; paheko_id?: number; status?: 'active' | 'archived' }): Promise<Project> {
    const response = await api.post('/projects', data);
    return response.data;
  },

  async update(id: number, data: Partial<Project>): Promise<Project> {
    const response = await api.patch(`/projects/${id}`, data);
    return response.data;
  },

  async delete(id: number): Promise<void> {
    await api.delete(`/projects/${id}`);
  },
};

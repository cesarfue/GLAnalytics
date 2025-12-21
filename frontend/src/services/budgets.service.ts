import axios from 'axios';
import { BudgetSnapshot } from '../types';

const API_URL = 'http://localhost:3000';

const getAuthHeader = () => {
  const token = localStorage.getItem('token');
  return token ? { Authorization: `Bearer ${token}` } : {};
};

export const budgetsService = {
  async createSnapshot(projectId: number, name: string, snapshotData: any[]): Promise<BudgetSnapshot> {
    const response = await axios.post(
      `${API_URL}/budgets/snapshots`,
      { projectId, name, snapshotData },
      { headers: getAuthHeader() }
    );
    return response.data;
  },

  async getSnapshotsByProject(projectId: number): Promise<BudgetSnapshot[]> {
    const response = await axios.get(
      `${API_URL}/budgets/snapshots/project/${projectId}`,
      { headers: getAuthHeader() }
    );
    return response.data;
  },

  async getSnapshot(id: number): Promise<BudgetSnapshot> {
    const response = await axios.get(
      `${API_URL}/budgets/snapshots/${id}`,
      { headers: getAuthHeader() }
    );
    return response.data;
  },

  async deleteSnapshot(id: number): Promise<void> {
    await axios.delete(
      `${API_URL}/budgets/snapshots/${id}`,
      { headers: getAuthHeader() }
    );
  },

  async setDefaultSnapshot(id: number, projectId: number): Promise<BudgetSnapshot> {
    const response = await axios.patch(
      `${API_URL}/budgets/snapshots/${id}/set-default`,
      { projectId },
      { headers: getAuthHeader() }
    );
    return response.data;
  },

  async getDefaultSnapshot(projectId: number): Promise<BudgetSnapshot | null> {
    const response = await axios.get(
      `${API_URL}/budgets/snapshots/project/${projectId}/default`,
      { headers: getAuthHeader() }
    );
    return response.data;
  },
};

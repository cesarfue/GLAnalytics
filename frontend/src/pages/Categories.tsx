import React, { useState, useEffect } from 'react';
import { Card } from '../components/Card';
import { Button } from '../components/Button';
import { Input } from '../components/Input';
import { Category } from '../types';
import { categoriesService } from '../services/categories.service';
import { useAuth } from '../contexts/AuthContext';

export const Categories: React.FC = () => {
  const { user } = useAuth();
  const [categories, setCategories] = useState<Category[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState('');
  const [showCreateForm, setShowCreateForm] = useState(false);
  const [editingCategory, setEditingCategory] = useState<Category | null>(null);
  const [formData, setFormData] = useState({
    code: '',
    label: '',
    type: 'expense' as 'expense' | 'revenue',
  });

  useEffect(() => {
    loadCategories();
  }, []);

  const loadCategories = async () => {
    try {
      const data = await categoriesService.getAll();
      setCategories(data);
    } catch (err: any) {
      setError(err.response?.data?.message || 'Échec du chargement des catégories');
    } finally {
      setIsLoading(false);
    }
  };

  const handleCreateOrUpdate = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    try {
      if (editingCategory) {
        await categoriesService.update(editingCategory.id, formData);
      } else {
        await categoriesService.create(formData);
      }

      setShowCreateForm(false);
      setEditingCategory(null);
      setFormData({
        code: '',
        label: '',
        type: 'expense',
      });
      loadCategories();
    } catch (err: any) {
      setError(err.response?.data?.message || `Échec ${editingCategory ? 'de la modification' : 'de la création'} de la catégorie`);
    }
  };

  const handleEdit = (category: Category) => {
    setEditingCategory(category);
    setFormData({
      code: category.code,
      label: category.label,
      type: category.type,
    });
    setShowCreateForm(true);
  };

  const handleCancelEdit = () => {
    setEditingCategory(null);
    setShowCreateForm(false);
    setFormData({
      code: '',
      label: '',
      type: 'expense',
    });
  };

  const handleDelete = async (id: number) => {
    if (!window.confirm('Êtes-vous sûr de vouloir supprimer cette catégorie ?')) return;

    try {
      await categoriesService.delete(id);
      loadCategories();
    } catch (err: any) {
      setError(err.response?.data?.message || 'Échec de la suppression de la catégorie');
    }
  };

  if (isLoading) {
    return (
      <div className="flex items-center justify-center py-12">
        <div className="text-gray-600">Chargement des catégories...</div>
      </div>
    );
  }

  const isAdmin = user?.role === 'admin';

  // Séparer les catégories par type
  const expenseCategories = categories.filter(c => c.type === 'expense');
  const revenueCategories = categories.filter(c => c.type === 'revenue');

  return (
    <div>
      <div className="flex justify-between items-center mb-6">
        <h1 className="text-3xl font-bold text-gray-800">Catégories</h1>
        {isAdmin && (
          <Button onClick={() => setShowCreateForm(!showCreateForm)}>
            {showCreateForm ? 'Annuler' : 'Nouvelle catégorie'}
          </Button>
        )}
      </div>

      {error && (
        <div className="bg-red-50 text-red-600 px-4 py-3 rounded-lg mb-6">
          {error}
        </div>
      )}

      {showCreateForm && isAdmin && (
        <Card className="mb-6" title={editingCategory ? 'Modifier la catégorie' : 'Créer une nouvelle catégorie'}>
          <form onSubmit={handleCreateOrUpdate} className="space-y-4">
            <div className="grid grid-cols-2 gap-4">
              <Input
                label="Code"
                value={formData.code}
                onChange={(e) => setFormData({ ...formData, code: e.target.value })}
                required
                placeholder="ex: 701"
              />
              <Input
                label="Libellé"
                value={formData.label}
                onChange={(e) => setFormData({ ...formData, label: e.target.value })}
                required
                placeholder="ex: 701 - Ventes de produits finis"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Type</label>
              <select
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary-500"
                value={formData.type}
                onChange={(e) => setFormData({ ...formData, type: e.target.value as 'expense' | 'revenue' })}
              >
                <option value="expense">Dépense</option>
                <option value="revenue">Recette</option>
              </select>
            </div>

            <div className="flex gap-2">
              <Button type="submit">
                {editingCategory ? 'Modifier la catégorie' : 'Créer la catégorie'}
              </Button>
              {editingCategory && (
                <Button type="button" variant="secondary" onClick={handleCancelEdit}>
                  Annuler
                </Button>
              )}
            </div>
          </form>
        </Card>
      )}

      <div className="grid grid-cols-2 gap-6">
        {/* Catégories de dépenses */}
        <Card title="Catégories de dépenses">
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead>
                <tr className="border-b border-gray-200">
                  <th className="text-left py-3 px-4 font-semibold text-gray-700">Code</th>
                  <th className="text-left py-3 px-4 font-semibold text-gray-700">Libellé</th>
                  {isAdmin && (
                    <th className="text-right py-3 px-4 font-semibold text-gray-700">Actions</th>
                  )}
                </tr>
              </thead>
              <tbody>
                {expenseCategories.length === 0 ? (
                  <tr>
                    <td colSpan={isAdmin ? 3 : 2} className="text-center py-8 text-gray-500">
                      Aucune catégorie de dépense
                    </td>
                  </tr>
                ) : (
                  expenseCategories.map((category) => (
                    <tr key={category.id} className="border-b border-gray-100 hover:bg-gray-50">
                      <td className="py-3 px-4 font-medium text-gray-700">{category.code}</td>
                      <td className="py-3 px-4">{category.label}</td>
                      {isAdmin && (
                        <td className="py-3 px-4 text-right">
                          <div className="flex justify-end gap-2">
                            <Button
                              variant="secondary"
                              onClick={() => handleEdit(category)}
                              className="text-sm px-3 py-1"
                            >
                              Modifier
                            </Button>
                            <Button
                              variant="danger"
                              onClick={() => handleDelete(category.id)}
                              className="text-sm px-3 py-1"
                            >
                              Supprimer
                            </Button>
                          </div>
                        </td>
                      )}
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
          {expenseCategories.length > 0 && (
            <div className="mt-4 pt-4 border-t border-gray-200 text-sm text-gray-600">
              {expenseCategories.length} catégorie{expenseCategories.length > 1 ? 's' : ''}
            </div>
          )}
        </Card>

        {/* Catégories de recettes */}
        <Card title="Catégories de recettes">
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead>
                <tr className="border-b border-gray-200">
                  <th className="text-left py-3 px-4 font-semibold text-gray-700">Code</th>
                  <th className="text-left py-3 px-4 font-semibold text-gray-700">Libellé</th>
                  {isAdmin && (
                    <th className="text-right py-3 px-4 font-semibold text-gray-700">Actions</th>
                  )}
                </tr>
              </thead>
              <tbody>
                {revenueCategories.length === 0 ? (
                  <tr>
                    <td colSpan={isAdmin ? 3 : 2} className="text-center py-8 text-gray-500">
                      Aucune catégorie de recette
                    </td>
                  </tr>
                ) : (
                  revenueCategories.map((category) => (
                    <tr key={category.id} className="border-b border-gray-100 hover:bg-gray-50">
                      <td className="py-3 px-4 font-medium text-gray-700">{category.code}</td>
                      <td className="py-3 px-4">{category.label}</td>
                      {isAdmin && (
                        <td className="py-3 px-4 text-right">
                          <div className="flex justify-end gap-2">
                            <Button
                              variant="secondary"
                              onClick={() => handleEdit(category)}
                              className="text-sm px-3 py-1"
                            >
                              Modifier
                            </Button>
                            <Button
                              variant="danger"
                              onClick={() => handleDelete(category.id)}
                              className="text-sm px-3 py-1"
                            >
                              Supprimer
                            </Button>
                          </div>
                        </td>
                      )}
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
          {revenueCategories.length > 0 && (
            <div className="mt-4 pt-4 border-t border-gray-200 text-sm text-gray-600">
              {revenueCategories.length} catégorie{revenueCategories.length > 1 ? 's' : ''}
            </div>
          )}
        </Card>
      </div>
    </div>
  );
};

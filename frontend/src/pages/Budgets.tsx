import React, { useState, useEffect } from 'react';
import { Card } from '../components/Card';
import { Button } from '../components/Button';
import { Modal } from '../components/Modal';
import { Input } from '../components/Input';
import { Transaction, Project, Category, CreateTransactionDto } from '../types';
import { transactionsService } from '../services/transactions.service';
import { projectsService } from '../services/projects.service';
import { categoriesService } from '../services/categories.service';

interface CategorySummary {
  category: string;
  plannedAmount: number;
  forecastAmount: number;
  totalAmount: number;
}

export const Budgets: React.FC = () => {
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [projects, setProjects] = useState<Project[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [selectedProjectId, setSelectedProjectId] = useState<number | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState('');
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [selectedCategory, setSelectedCategory] = useState<string>('');
  const [transactionType, setTransactionType] = useState<'expense' | 'revenue'>('expense');
  const [formData, setFormData] = useState<CreateTransactionDto>({
    date: new Date().toISOString().split('T')[0],
    balance: 0,
    income: 0,
    expense: 0,
    category: '',
    projectId: undefined,
    label: '',
    reference: '',
    comment: '',
    completed: false,
  });

  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    try {
      const [transactionsData, projectsData, categoriesData] = await Promise.all([
        transactionsService.getAll(),
        projectsService.getAll(),
        categoriesService.getAll(),
      ]);
      setTransactions(transactionsData);
      setProjects(projectsData);
      setCategories(categoriesData);
    } catch (err: any) {
      setError(err.response?.data?.message || 'Échec du chargement des données');
    } finally {
      setIsLoading(false);
    }
  };

  const formatCurrency = (value: number) => {
    return new Intl.NumberFormat('fr-FR', {
      style: 'currency',
      currency: 'EUR',
    }).format(value);
  };

  const handleAddExpense = (category: string, type: 'expense' | 'revenue') => {
    setSelectedCategory(category);
    setTransactionType(type);
    setFormData({
      date: new Date().toISOString().split('T')[0],
      balance: 0,
      income: type === 'revenue' ? 0 : 0,
      expense: type === 'expense' ? 0 : 0,
      category: category,
      projectId: selectedProjectId || undefined,
      label: '',
      reference: '',
      comment: '',
      completed: false,
    });
    setIsModalOpen(true);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    try {
      await transactionsService.create(formData);
      setIsModalOpen(false);
      setFormData({
        date: new Date().toISOString().split('T')[0],
        balance: 0,
        income: 0,
        expense: 0,
        category: '',
        projectId: undefined,
        label: '',
        reference: '',
        comment: '',
        completed: false,
      });
      loadData();
    } catch (err: any) {
      setError(err.response?.data?.message || 'Échec de la création de la transaction');
    }
  };

  const handleCloseModal = () => {
    setIsModalOpen(false);
    setFormData({
      date: new Date().toISOString().split('T')[0],
      balance: 0,
      income: 0,
      expense: 0,
      category: '',
      projectId: undefined,
      label: '',
      reference: '',
      comment: '',
      completed: false,
    });
  };

  const filteredTransactions = selectedProjectId
    ? transactions.filter(t => t.projectId === selectedProjectId && t.kind === 'forecast')
    : transactions.filter(t => t.kind === 'forecast');

  // Séparer les transactions en dépenses et recettes (uniquement prévisionnelles)
  const { expenseCategories, revenueCategories, totalExpenses, totalRevenues } = React.useMemo(() => {
    const expenseMap = new Map<string, CategorySummary>();
    const revenueMap = new Map<string, CategorySummary>();

    filteredTransactions.forEach(transaction => {
      // Traiter les dépenses
      if (transaction.expense > 0) {
        const existing = expenseMap.get(transaction.category) || {
          category: transaction.category,
          plannedAmount: 0,
          forecastAmount: 0,
          totalAmount: 0,
        };

        if (transaction.kind === 'planned') {
          existing.plannedAmount += transaction.expense;
        } else {
          existing.forecastAmount += transaction.expense;
        }
        existing.totalAmount += transaction.expense;

        expenseMap.set(transaction.category, existing);
      }

      // Traiter les recettes
      if (transaction.income > 0) {
        const existing = revenueMap.get(transaction.category) || {
          category: transaction.category,
          plannedAmount: 0,
          forecastAmount: 0,
          totalAmount: 0,
        };

        if (transaction.kind === 'planned') {
          existing.plannedAmount += transaction.income;
        } else {
          existing.forecastAmount += transaction.income;
        }
        existing.totalAmount += transaction.income;

        revenueMap.set(transaction.category, existing);
      }
    });

    const expenseCategories = Array.from(expenseMap.values()).sort((a, b) =>
      a.category.localeCompare(b.category)
    );

    const revenueCategories = Array.from(revenueMap.values()).sort((a, b) =>
      a.category.localeCompare(b.category)
    );

    const totalExpenses = expenseCategories.reduce((sum, cat) => sum + cat.totalAmount, 0);
    const totalRevenues = revenueCategories.reduce((sum, cat) => sum + cat.totalAmount, 0);

    return { expenseCategories, revenueCategories, totalExpenses, totalRevenues };
  }, [filteredTransactions]);

  const balance = totalRevenues - totalExpenses;

  if (isLoading) {
    return (
      <div className="flex items-center justify-center py-12">
        <div className="text-gray-600">Chargement des budgets...</div>
      </div>
    );
  }

  const selectedProject = projects.find(p => p.id === selectedProjectId);

  return (
    <div>
      <div className="flex justify-between items-center mb-6">
        <h1 className="text-3xl font-bold text-gray-800">Budgets prévisionnels</h1>
      </div>

      {error && (
        <div className="bg-red-50 text-red-600 px-4 py-3 rounded-lg mb-6">
          {error}
        </div>
      )}

      <Card className="mb-6">
        <div className="flex items-center gap-4">
          <label className="font-medium text-gray-700">Projet :</label>
          <select
            className="flex-1 px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary-500"
            value={selectedProjectId || ''}
            onChange={(e) => setSelectedProjectId(e.target.value ? parseInt(e.target.value) : null)}
          >
            <option value="">Tous les projets</option>
            {projects.filter(p => p.status === 'active').map((project) => (
              <option key={project.id} value={project.id}>
                {project.name} ({project.year})
              </option>
            ))}
          </select>
          <Button onClick={() => {
            setSelectedCategory('');
            setTransactionType('expense');
            setFormData({
              date: new Date().toISOString().split('T')[0],
              balance: 0,
              income: 0,
              expense: 0,
              category: '',
              projectId: selectedProjectId || undefined,
              label: '',
              reference: '',
              comment: '',
              completed: false,
            });
            setIsModalOpen(true);
          }}>
            + Ajouter une catégorie
          </Button>
        </div>
      </Card>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-6">
        <Card className="bg-gradient-to-br from-red-500 to-red-600 text-white">
          <h3 className="text-lg font-semibold mb-2">Dépenses totales</h3>
          <p className="text-3xl font-bold">{formatCurrency(totalExpenses)}</p>
          <div className="mt-2 text-sm text-red-100">
            {selectedProject ? selectedProject.name : 'Tous les projets'}
          </div>
        </Card>

        <Card className="bg-gradient-to-br from-green-500 to-green-600 text-white">
          <h3 className="text-lg font-semibold mb-2">Recettes totales</h3>
          <p className="text-3xl font-bold">{formatCurrency(totalRevenues)}</p>
          <div className="mt-2 text-sm text-green-100">
            {selectedProject ? selectedProject.name : 'Tous les projets'}
          </div>
        </Card>

        <Card className={`bg-gradient-to-br ${balance >= 0 ? 'from-blue-500 to-blue-600' : 'from-orange-500 to-orange-600'} text-white`}>
          <h3 className="text-lg font-semibold mb-2">Solde prévisionnel</h3>
          <p className="text-3xl font-bold">{formatCurrency(balance)}</p>
          <div className="mt-2 text-sm opacity-90">
            {balance >= 0 ? 'Excédent' : 'Déficit'}
          </div>
        </Card>
      </div>

      <div className="grid grid-cols-2 gap-6">
        {/* Dépenses */}
        <Card title="Dépenses prévisionnelles">
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead>
                <tr className="border-b-2 border-gray-300">
                  <th className="text-left py-3 px-4 font-semibold text-gray-700">Catégorie</th>
                  <th className="text-right py-3 px-4 font-semibold text-gray-700">Montant prévisionnel</th>
                  <th className="text-right py-3 px-4 font-semibold text-gray-700">Actions</th>
                </tr>
              </thead>
              <tbody>
                {expenseCategories.length === 0 ? (
                  <tr>
                    <td colSpan={3} className="text-center py-8 text-gray-500">
                      Aucune dépense prévisionnelle
                    </td>
                  </tr>
                ) : (
                  <>
                    {expenseCategories.map((summary) => (
                      <tr key={summary.category} className="border-b border-gray-100 hover:bg-gray-50">
                        <td className="py-3 px-4 font-medium">{summary.category}</td>
                        <td className="py-3 px-4 text-right font-semibold text-red-700 text-lg">
                          {formatCurrency(summary.totalAmount)}
                        </td>
                        <td className="py-3 px-4 text-right">
                          <Button
                            variant="secondary"
                            onClick={() => handleAddExpense(summary.category, 'expense')}
                            className="text-xs px-2 py-1"
                          >
                            Modifier
                          </Button>
                        </td>
                      </tr>
                    ))}
                    <tr className="border-t-2 border-gray-300 bg-red-50 font-semibold">
                      <td className="py-3 px-4">TOTAL DÉPENSES</td>
                      <td className="py-3 px-4 text-right text-xl text-red-700">
                        {formatCurrency(totalExpenses)}
                      </td>
                      <td></td>
                    </tr>
                  </>
                )}
              </tbody>
            </table>
          </div>
        </Card>

        {/* Recettes */}
        <Card title="Recettes prévisionnelles">
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead>
                <tr className="border-b-2 border-gray-300">
                  <th className="text-left py-3 px-4 font-semibold text-gray-700">Catégorie</th>
                  <th className="text-right py-3 px-4 font-semibold text-gray-700">Montant prévisionnel</th>
                  <th className="text-right py-3 px-4 font-semibold text-gray-700">Actions</th>
                </tr>
              </thead>
              <tbody>
                {revenueCategories.length === 0 ? (
                  <tr>
                    <td colSpan={3} className="text-center py-8 text-gray-500">
                      Aucune recette prévisionnelle
                    </td>
                  </tr>
                ) : (
                  <>
                    {revenueCategories.map((summary) => (
                      <tr key={summary.category} className="border-b border-gray-100 hover:bg-gray-50">
                        <td className="py-3 px-4 font-medium">{summary.category}</td>
                        <td className="py-3 px-4 text-right font-semibold text-green-700 text-lg">
                          {formatCurrency(summary.totalAmount)}
                        </td>
                        <td className="py-3 px-4 text-right">
                          <Button
                            variant="secondary"
                            onClick={() => handleAddExpense(summary.category, 'revenue')}
                            className="text-xs px-2 py-1"
                          >
                            Modifier
                          </Button>
                        </td>
                      </tr>
                    ))}
                    <tr className="border-t-2 border-gray-300 bg-green-50 font-semibold">
                      <td className="py-3 px-4">TOTAL RECETTES</td>
                      <td className="py-3 px-4 text-right text-xl text-green-700">
                        {formatCurrency(totalRevenues)}
                      </td>
                      <td></td>
                    </tr>
                  </>
                )}
              </tbody>
            </table>
          </div>
        </Card>
      </div>

      <Modal
        isOpen={isModalOpen}
        onClose={handleCloseModal}
        title={`Ajouter une ${transactionType === 'expense' ? 'dépense' : 'recette'} - ${selectedCategory}`}
      >
        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Catégorie</label>
            <select
              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary-500"
              value={formData.category}
              onChange={(e) => setFormData({ ...formData, category: e.target.value })}
              required
              disabled={!!selectedCategory}
            >
              <option value="">Sélectionner une catégorie</option>
              {categories
                .filter(cat => transactionType === 'expense' ? cat.type === 'expense' : cat.type === 'revenue')
                .map((category) => (
                  <option key={category.id} value={`${category.code} - ${category.label}`}>
                    {category.code} - {category.label}
                  </option>
                ))}
            </select>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Type</label>
            <select
              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary-500"
              value={transactionType}
              onChange={(e) => {
                const newType = e.target.value as 'expense' | 'revenue';
                setTransactionType(newType);
                if (newType === 'expense') {
                  setFormData({ ...formData, expense: formData.income || formData.expense, income: 0 });
                } else {
                  setFormData({ ...formData, income: formData.expense || formData.income, expense: 0 });
                }
              }}
            >
              <option value="expense">Dépense</option>
              <option value="revenue">Recette</option>
            </select>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <Input
              type="date"
              label="Date"
              value={formData.date}
              onChange={(e) => setFormData({ ...formData, date: e.target.value })}
              required
            />
            <Input
              type="number"
              step="0.01"
              label={transactionType === 'expense' ? 'Montant de la dépense' : 'Montant de la recette'}
              value={transactionType === 'expense' ? formData.expense : formData.income}
              onChange={(e) => {
                const value = parseFloat(e.target.value) || 0;
                if (transactionType === 'expense') {
                  setFormData({ ...formData, expense: value, income: 0 });
                } else {
                  setFormData({ ...formData, income: value, expense: 0 });
                }
              }}
              required
            />
          </div>

          <Input
            label="Libellé"
            value={formData.label}
            onChange={(e) => setFormData({ ...formData, label: e.target.value })}
            placeholder="Laisser vide pour une transaction prévisionnelle"
          />

          <div className="grid grid-cols-2 gap-4">
            <Input
              label="Référence"
              value={formData.reference}
              onChange={(e) => setFormData({ ...formData, reference: e.target.value })}
              placeholder="Référence optionnelle"
            />
            <Input
              label="Commentaire"
              value={formData.comment}
              onChange={(e) => setFormData({ ...formData, comment: e.target.value })}
              placeholder="Commentaire optionnel"
            />
          </div>

          <div className="flex items-center">
            <input
              type="checkbox"
              id="completed-budget"
              checked={formData.completed}
              onChange={(e) => setFormData({ ...formData, completed: e.target.checked })}
              className="h-4 w-4 text-primary-600 focus:ring-primary-500 border-gray-300 rounded"
            />
            <label htmlFor="completed-budget" className="ml-2 block text-sm text-gray-700">
              Transaction complétée
            </label>
          </div>

          <div className="flex justify-between items-center pt-4">
            <div className="text-sm text-gray-600">
              {formData.label ? (
                <span className="text-green-600 font-medium">✓ Transaction planifiée</span>
              ) : (
                <span className="text-blue-600 font-medium">~ Transaction prévisionnelle</span>
              )}
            </div>
            <div className="flex gap-2">
              <Button type="submit">
                Créer la transaction
              </Button>
              <Button type="button" variant="secondary" onClick={handleCloseModal}>
                Annuler
              </Button>
            </div>
          </div>
        </form>
      </Modal>
    </div>
  );
};

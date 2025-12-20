import React, { useState, useEffect } from 'react';
import { Card } from '../components/Card';
import { Button } from '../components/Button';
import { Modal } from '../components/Modal';
import { Input } from '../components/Input';
import { Transaction, Project, Category, CreateTransactionDto, BudgetSnapshot } from '../types';
import { transactionsService } from '../services/transactions.service';
import { projectsService } from '../services/projects.service';
import { categoriesService } from '../services/categories.service';
import { budgetsService } from '../services/budgets.service';

interface CategorySummary {
  category: string;
  amount: number;
  transactionIds: number[];
}

export const Budgets: React.FC = () => {
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [projects, setProjects] = useState<Project[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [snapshots, setSnapshots] = useState<BudgetSnapshot[]>([]);
  const [selectedProjectId, setSelectedProjectId] = useState<number | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState('');
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [isSaveSnapshotModalOpen, setIsSaveSnapshotModalOpen] = useState(false);
  const [snapshotName, setSnapshotName] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<string>('');
  const [transactionType, setTransactionType] = useState<'expense' | 'revenue'>('expense');
  const [editingCell, setEditingCell] = useState<{ category: string; type: 'expense' | 'revenue' } | null>(null);
  const [editAmount, setEditAmount] = useState<string>('');
  const [formData, setFormData] = useState<CreateTransactionDto>({
    date: new Date().toISOString().split('T')[0],
    balance: 0,
    income: 0,
    expense: 0,
    category: '',
    projectId: undefined,
  });

  useEffect(() => {
    loadData();
  }, []);

  useEffect(() => {
    if (selectedProjectId) {
      loadSnapshots();
    }
  }, [selectedProjectId]);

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

  const loadSnapshots = async () => {
    if (!selectedProjectId) return;
    try {
      const snapshotsData = await budgetsService.getSnapshotsByProject(selectedProjectId);
      setSnapshots(snapshotsData);
    } catch (err: any) {
      console.error('Failed to load snapshots:', err);
    }
  };

  const handleSaveSnapshot = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedProjectId) return;

    try {
      const snapshotData = filteredTransactions.map(t => ({
        category: t.category,
        expense: t.expense,
        income: t.income,
        kind: t.kind,
      }));

      await budgetsService.createSnapshot(selectedProjectId, snapshotName, snapshotData);
      setIsSaveSnapshotModalOpen(false);
      setSnapshotName('');
      await loadSnapshots();
    } catch (err: any) {
      setError(err.response?.data?.message || 'Échec de la sauvegarde du snapshot');
    }
  };

  const handleLoadSnapshot = async (snapshotId: number) => {
    try {
      const snapshot = await budgetsService.getSnapshot(snapshotId);
      const snapshotData = JSON.parse(snapshot.snapshotData);

      // Delete existing forecast transactions for this project
      const existingForecasts = transactions.filter(
        t => t.projectId === selectedProjectId && t.kind === 'forecast'
      );

      for (const transaction of existingForecasts) {
        await transactionsService.delete(transaction.id);
      }

      // Create new transactions from snapshot
      const selectedProject = projects.find(p => p.id === selectedProjectId);
      const projectDate = selectedProject?.forecastStartDate || new Date().toISOString().split('T')[0];

      for (const item of snapshotData) {
        await transactionsService.create({
          date: projectDate,
          balance: 0,
          income: item.income || 0,
          expense: item.expense || 0,
          category: item.category,
          projectId: selectedProjectId || undefined,
        });
      }

      await loadData();
    } catch (err: any) {
      setError(err.response?.data?.message || 'Échec du chargement du snapshot');
    }
  };

  const formatDateTime = (dateString: string) => {
    return new Intl.DateTimeFormat('fr-FR', {
      dateStyle: 'short',
      timeStyle: 'short',
    }).format(new Date(dateString));
  };

  const formatCurrency = (value: number) => {
    return new Intl.NumberFormat('fr-FR', {
      style: 'currency',
      currency: 'EUR',
    }).format(value);
  };

  const handleAddExpense = (category: string, type: 'expense' | 'revenue') => {
    const selectedProject = projects.find(p => p.id === selectedProjectId);
    const projectDate = selectedProject?.forecastStartDate || new Date().toISOString().split('T')[0];

    setSelectedCategory(category);
    setTransactionType(type);
    setFormData({
      date: projectDate,
      balance: 0,
      income: type === 'revenue' ? 0 : 0,
      expense: type === 'expense' ? 0 : 0,
      category: category,
      projectId: selectedProjectId || undefined,
    });
    setIsModalOpen(true);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    try {
      // Check if a forecast transaction already exists for this category and project
      const existingTransaction = filteredTransactions.find(
        t => t.category === formData.category && t.kind === 'forecast'
      );

      if (existingTransaction) {
        // Update existing transaction
        const updateData = {
          ...formData,
          expense: transactionType === 'expense' ? formData.expense : existingTransaction.expense,
          income: transactionType === 'revenue' ? formData.income : existingTransaction.income,
        };
        await transactionsService.update(existingTransaction.id, updateData);
      } else {
        // Create new transaction
        await transactionsService.create(formData);
      }

      setIsModalOpen(false);
      setFormData({
        date: new Date().toISOString().split('T')[0],
        balance: 0,
        income: 0,
        expense: 0,
        category: '',
        projectId: undefined,
      });
      loadData();
    } catch (err: any) {
      setError(err.response?.data?.message || 'Échec de la sauvegarde de la transaction');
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
    });
  };

  const handleDoubleClick = (summary: CategorySummary, type: 'expense' | 'revenue') => {
    setEditingCell({ category: summary.category, type });
    setEditAmount(summary.amount.toString());
  };

  const handleAmountChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setEditAmount(e.target.value);
  };

  const handleAmountBlur = async () => {
    if (!editingCell) return;

    const newAmount = parseFloat(editAmount) || 0;
    const { category, type } = editingCell;

    // Find ALL existing forecast transactions for this category (there might be duplicates)
    const existingTransactions = filteredTransactions.filter(
      t => t.category === category && t.kind === 'forecast'
    );

    // Calculate the current total amount for this category
    const currentAmount = existingTransactions.reduce((sum, t) => {
      return sum + (type === 'expense' ? t.expense : t.income);
    }, 0);

    if (currentAmount === newAmount) {
      // No change, just close the editor
      setEditingCell(null);
      setEditAmount('');
      return;
    }

    try {
      // Preserve the project ID and date from the existing transactions
      const preservedProjectId = existingTransactions[0]?.projectId || selectedProjectId || undefined;
      const preservedDate = existingTransactions[0]?.date ||
        projects.find(p => p.id === preservedProjectId)?.forecastStartDate ||
        new Date().toISOString().split('T')[0];

      // Delete all existing forecast transactions for this category
      for (const transaction of existingTransactions) {
        await transactionsService.delete(transaction.id);
      }

      // Create a single new transaction with the new amount (if not zero)
      if (newAmount > 0) {
        const createData: CreateTransactionDto = {
          date: preservedDate,
          balance: 0,
          expense: type === 'expense' ? newAmount : 0,
          income: type === 'revenue' ? newAmount : 0,
          category: category,
          projectId: preservedProjectId,
        };
        await transactionsService.create(createData);
      }

      await loadData();
      setEditingCell(null);
      setEditAmount('');
    } catch (err: any) {
      setError(err.response?.data?.message || 'Échec de la mise à jour du montant');
      setEditingCell(null);
      setEditAmount('');
    }
  };

  const handleAmountKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter') {
      handleAmountBlur();
    } else if (e.key === 'Escape') {
      setEditingCell(null);
      setEditAmount('');
    }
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
          amount: 0,
          transactionIds: [],
        };

        existing.amount += transaction.expense;
        existing.transactionIds.push(transaction.id);

        expenseMap.set(transaction.category, existing);
      }

      // Traiter les recettes
      if (transaction.income > 0) {
        const existing = revenueMap.get(transaction.category) || {
          category: transaction.category,
          amount: 0,
          transactionIds: [],
        };

        existing.amount += transaction.income;
        existing.transactionIds.push(transaction.id);

        revenueMap.set(transaction.category, existing);
      }
    });

    const expenseCategories = Array.from(expenseMap.values()).sort((a, b) =>
      a.category.localeCompare(b.category)
    );

    const revenueCategories = Array.from(revenueMap.values()).sort((a, b) =>
      a.category.localeCompare(b.category)
    );

    const totalExpenses = expenseCategories.reduce((sum, cat) => sum + cat.amount, 0);
    const totalRevenues = revenueCategories.reduce((sum, cat) => sum + cat.amount, 0);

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
        <div className="space-y-4">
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
              const selectedProject = projects.find(p => p.id === selectedProjectId);
              const projectDate = selectedProject?.forecastStartDate || new Date().toISOString().split('T')[0];

              setSelectedCategory('');
              setTransactionType('expense');
              setFormData({
                date: projectDate,
                balance: 0,
                income: 0,
                expense: 0,
                category: '',
                projectId: selectedProjectId || undefined,
              });
              setIsModalOpen(true);
            }}>
              + Ajouter une catégorie
            </Button>
          </div>

          {selectedProjectId && (
            <div className="flex items-center gap-4 pt-2 border-t">
              <label className="font-medium text-gray-700">Sauvegardes :</label>
              <select
                className="flex-1 px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary-500"
                onChange={(e) => {
                  if (e.target.value) {
                    handleLoadSnapshot(parseInt(e.target.value));
                  }
                }}
                value=""
              >
                <option value="">Charger une sauvegarde...</option>
                {snapshots.map((snapshot) => (
                  <option key={snapshot.id} value={snapshot.id}>
                    {snapshot.name} - {snapshot.createdBy.firstName} {snapshot.createdBy.lastName} ({formatDateTime(snapshot.createdAt)})
                  </option>
                ))}
              </select>
              <Button
                onClick={() => setIsSaveSnapshotModalOpen(true)}
                variant="secondary"
              >
                💾 Sauvegarder
              </Button>
            </div>
          )}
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
                </tr>
              </thead>
              <tbody>
                {expenseCategories.length === 0 ? (
                  <tr>
                    <td colSpan={2} className="text-center py-8 text-gray-500">
                      Aucune dépense prévisionnelle
                    </td>
                  </tr>
                ) : (
                  <>
                    {expenseCategories.map((summary) => (
                      <tr key={summary.category} className="border-b border-gray-100 hover:bg-gray-50">
                        <td className="py-3 px-4 font-medium">{summary.category}</td>
                        <td
                          className="py-3 px-4 text-right font-semibold text-red-700 text-lg cursor-pointer hover:bg-gray-100"
                          onDoubleClick={() => handleDoubleClick(summary, 'expense')}
                        >
                          {editingCell?.category === summary.category && editingCell?.type === 'expense' ? (
                            <input
                              type="number"
                              step="0.01"
                              value={editAmount}
                              onChange={handleAmountChange}
                              onBlur={handleAmountBlur}
                              onKeyDown={handleAmountKeyDown}
                              className="w-full text-right px-2 py-1 border border-blue-500 rounded focus:outline-none focus:ring-2 focus:ring-blue-500"
                              autoFocus
                            />
                          ) : (
                            formatCurrency(summary.amount)
                          )}
                        </td>
                      </tr>
                    ))}
                    <tr className="border-t-2 border-gray-300 bg-red-50 font-semibold">
                      <td className="py-3 px-4">TOTAL DÉPENSES</td>
                      <td className="py-3 px-4 text-right text-xl text-red-700">
                        {formatCurrency(totalExpenses)}
                      </td>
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
                </tr>
              </thead>
              <tbody>
                {revenueCategories.length === 0 ? (
                  <tr>
                    <td colSpan={2} className="text-center py-8 text-gray-500">
                      Aucune recette prévisionnelle
                    </td>
                  </tr>
                ) : (
                  <>
                    {revenueCategories.map((summary) => (
                      <tr key={summary.category} className="border-b border-gray-100 hover:bg-gray-50">
                        <td className="py-3 px-4 font-medium">{summary.category}</td>
                        <td
                          className="py-3 px-4 text-right font-semibold text-green-700 text-lg cursor-pointer hover:bg-gray-100"
                          onDoubleClick={() => handleDoubleClick(summary, 'revenue')}
                        >
                          {editingCell?.category === summary.category && editingCell?.type === 'revenue' ? (
                            <input
                              type="number"
                              step="0.01"
                              value={editAmount}
                              onChange={handleAmountChange}
                              onBlur={handleAmountBlur}
                              onKeyDown={handleAmountKeyDown}
                              className="w-full text-right px-2 py-1 border border-blue-500 rounded focus:outline-none focus:ring-2 focus:ring-blue-500"
                              autoFocus
                            />
                          ) : (
                            formatCurrency(summary.amount)
                          )}
                        </td>
                      </tr>
                    ))}
                    <tr className="border-t-2 border-gray-300 bg-green-50 font-semibold">
                      <td className="py-3 px-4">TOTAL RECETTES</td>
                      <td className="py-3 px-4 text-right text-xl text-green-700">
                        {formatCurrency(totalRevenues)}
                      </td>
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

          <div className="flex justify-between items-center pt-4">
            <div className="flex gap-2">
              <Button type="submit">
                Sauvegarder
              </Button>
              <Button type="button" variant="secondary" onClick={handleCloseModal}>
                Annuler
              </Button>
            </div>
          </div>
        </form>
      </Modal>

      <Modal
        isOpen={isSaveSnapshotModalOpen}
        onClose={() => {
          setIsSaveSnapshotModalOpen(false);
          setSnapshotName('');
        }}
        title="Sauvegarder le budget prévisionnel"
      >
        <form onSubmit={handleSaveSnapshot} className="space-y-4">
          <Input
            type="text"
            label="Nom de la sauvegarde"
            value={snapshotName}
            onChange={(e) => setSnapshotName(e.target.value)}
            placeholder="Ex: Budget Mars 2024"
            required
          />

          <div className="text-sm text-gray-600">
            Cette sauvegarde contiendra tous les budgets prévisionnels actuels pour le projet sélectionné.
          </div>

          <div className="flex justify-between items-center pt-4">
            <div className="flex gap-2">
              <Button type="submit">
                Sauvegarder
              </Button>
              <Button
                type="button"
                variant="secondary"
                onClick={() => {
                  setIsSaveSnapshotModalOpen(false);
                  setSnapshotName('');
                }}
              >
                Annuler
              </Button>
            </div>
          </div>
        </form>
      </Modal>
    </div>
  );
};

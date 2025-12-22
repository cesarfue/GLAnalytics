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

type ViewMode = 'comptable' | 'detaillee';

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
  const [viewMode, setViewMode] = useState<ViewMode>('comptable');
  const [editingTransactions, setEditingTransactions] = useState<number[]>([]);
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

  const handleModify = (transactionIds: number[], type: 'expense' | 'revenue') => {
    const selectedProject = projects.find(p => p.id === selectedProjectId);
    const projectDate = selectedProject?.forecastStartDate || new Date().toISOString().split('T')[0];

    // Get the first transaction to populate the form
    const firstTransaction = transactions.find(t => t.id === transactionIds[0]);

    if (!firstTransaction) return;

    setEditingTransactions(transactionIds);
    setSelectedCategory(firstTransaction.category);
    setTransactionType(type);

    // Calculate total amount for all transactions being edited
    const totalAmount = transactions
      .filter(t => transactionIds.includes(t.id))
      .reduce((sum, t) => sum + (type === 'expense' ? t.expense : t.income), 0);

    setFormData({
      date: firstTransaction.date || projectDate,
      balance: 0,
      income: type === 'revenue' ? totalAmount : 0,
      expense: type === 'expense' ? totalAmount : 0,
      category: firstTransaction.category,
      projectId: firstTransaction.projectId || selectedProjectId || undefined,
      label: firstTransaction.label,
      pole: firstTransaction.pole,
    });
    setIsModalOpen(true);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    try {
      if (editingTransactions.length > 0) {
        // Editing mode: delete all transactions being edited and create new one(s)
        for (const transactionId of editingTransactions) {
          await transactionsService.delete(transactionId);
        }

        // Create new transaction with updated amount (if not zero)
        const amount = transactionType === 'expense' ? formData.expense : formData.income;
        if (amount && amount > 0) {
          await transactionsService.create(formData);
        }

        setEditingTransactions([]);
      } else {
        // Adding new transaction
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
    setEditingTransactions([]);
    setFormData({
      date: new Date().toISOString().split('T')[0],
      balance: 0,
      income: 0,
      expense: 0,
      category: '',
      projectId: undefined,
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

  // Vue par pôle - transactions individuelles groupées par pôle
  const { expensesByPole, revenuesByPole } = React.useMemo(() => {
    const expensesByPole = new Map<string, Transaction[]>();
    const revenuesByPole = new Map<string, Transaction[]>();

    filteredTransactions.forEach(transaction => {
      const pole = transaction.pole || 'Sans pôle';

      if (transaction.expense > 0) {
        const existing = expensesByPole.get(pole) || [];
        existing.push(transaction);
        expensesByPole.set(pole, existing);
      }

      if (transaction.income > 0) {
        const existing = revenuesByPole.get(pole) || [];
        existing.push(transaction);
        revenuesByPole.set(pole, existing);
      }
    });

    return { expensesByPole, revenuesByPole };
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

          <div className="flex items-center gap-4 pt-2 border-t">
            <label className="font-medium text-gray-700">Vue :</label>
            <div className="flex gap-2">
              <button
                className={`px-4 py-2 rounded-lg font-medium transition-colors ${
                  viewMode === 'comptable'
                    ? 'bg-primary-600 text-white'
                    : 'bg-gray-200 text-gray-700 hover:bg-gray-300'
                }`}
                onClick={() => setViewMode('comptable')}
              >
                Vue Comptable
              </button>
              <button
                className={`px-4 py-2 rounded-lg font-medium transition-colors ${
                  viewMode === 'detaillee'
                    ? 'bg-primary-600 text-white'
                    : 'bg-gray-200 text-gray-700 hover:bg-gray-300'
                }`}
                onClick={() => setViewMode('detaillee')}
              >
                Vue Détaillée
              </button>
            </div>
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

      {viewMode === 'comptable' ? (
        <div className="grid grid-cols-2 gap-6">
          {/* Vue Comptable - Dépenses */}
          <Card title="Dépenses prévisionnelles">
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead>
                  <tr className="border-b-2 border-gray-300">
                    <th className="text-left py-3 px-4 font-semibold text-gray-700">Catégorie</th>
                    <th className="text-right py-3 px-4 font-semibold text-gray-700">Montant prévisionnel</th>
                    <th className="text-center py-3 px-4 font-semibold text-gray-700">Action</th>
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
                            {formatCurrency(summary.amount)}
                          </td>
                          <td className="py-3 px-4 text-center">
                            <Button
                              variant="secondary"
                              onClick={() => handleModify(summary.transactionIds, 'expense')}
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

          {/* Vue Comptable - Recettes */}
          <Card title="Recettes prévisionnelles">
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead>
                  <tr className="border-b-2 border-gray-300">
                    <th className="text-left py-3 px-4 font-semibold text-gray-700">Catégorie</th>
                    <th className="text-right py-3 px-4 font-semibold text-gray-700">Montant prévisionnel</th>
                    <th className="text-center py-3 px-4 font-semibold text-gray-700">Action</th>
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
                            {formatCurrency(summary.amount)}
                          </td>
                          <td className="py-3 px-4 text-center">
                            <Button
                              variant="secondary"
                              onClick={() => handleModify(summary.transactionIds, 'revenue')}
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
      ) : (
        <div className="grid grid-cols-2 gap-6">
          {/* Vue par Pôle - Dépenses */}
          <Card title="Dépenses par pôle">
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead>
                  <tr className="border-b-2 border-gray-300">
                    <th className="text-left py-3 px-4 font-semibold text-gray-700">Pôle / Catégorie</th>
                    <th className="text-left py-3 px-4 font-semibold text-gray-700">Libellé</th>
                    <th className="text-right py-3 px-4 font-semibold text-gray-700">Montant</th>
                    <th className="text-center py-3 px-4 font-semibold text-gray-700">Action</th>
                  </tr>
                </thead>
                <tbody>
                  {expensesByPole.size === 0 ? (
                    <tr>
                      <td colSpan={4} className="text-center py-8 text-gray-500">
                        Aucune dépense prévisionnelle
                      </td>
                    </tr>
                  ) : (
                    <>
                      {Array.from(expensesByPole.entries())
                        .sort(([a], [b]) => a.localeCompare(b))
                        .map(([pole, transactions]) => (
                          <React.Fragment key={pole}>
                            <tr className="bg-gray-100 border-b border-gray-300">
                              <td colSpan={4} className="py-2 px-4 font-bold text-gray-800">
                                {pole}
                              </td>
                            </tr>
                            {transactions.map((transaction) => (
                              <tr key={transaction.id} className="border-b border-gray-100 hover:bg-gray-50">
                                <td className="py-3 px-4 pl-8 text-sm">{transaction.category}</td>
                                <td className="py-3 px-4 text-sm">{transaction.label || '-'}</td>
                                <td className="py-3 px-4 text-right font-semibold text-red-700">
                                  {formatCurrency(transaction.expense)}
                                </td>
                                <td className="py-3 px-4 text-center">
                                  <Button
                                    variant="secondary"
                                    onClick={() => handleModify([transaction.id], 'expense')}
                                  >
                                    Modifier
                                  </Button>
                                </td>
                              </tr>
                            ))}
                          </React.Fragment>
                        ))}
                      <tr className="border-t-2 border-gray-300 bg-red-50 font-semibold">
                        <td colSpan={2} className="py-3 px-4">TOTAL DÉPENSES</td>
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

          {/* Vue par Pôle - Recettes */}
          <Card title="Recettes par pôle">
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead>
                  <tr className="border-b-2 border-gray-300">
                    <th className="text-left py-3 px-4 font-semibold text-gray-700">Pôle / Catégorie</th>
                    <th className="text-left py-3 px-4 font-semibold text-gray-700">Libellé</th>
                    <th className="text-right py-3 px-4 font-semibold text-gray-700">Montant</th>
                    <th className="text-center py-3 px-4 font-semibold text-gray-700">Action</th>
                  </tr>
                </thead>
                <tbody>
                  {revenuesByPole.size === 0 ? (
                    <tr>
                      <td colSpan={4} className="text-center py-8 text-gray-500">
                        Aucune recette prévisionnelle
                      </td>
                    </tr>
                  ) : (
                    <>
                      {Array.from(revenuesByPole.entries())
                        .sort(([a], [b]) => a.localeCompare(b))
                        .map(([pole, transactions]) => (
                          <React.Fragment key={pole}>
                            <tr className="bg-gray-100 border-b border-gray-300">
                              <td colSpan={4} className="py-2 px-4 font-bold text-gray-800">
                                {pole}
                              </td>
                            </tr>
                            {transactions.map((transaction) => (
                              <tr key={transaction.id} className="border-b border-gray-100 hover:bg-gray-50">
                                <td className="py-3 px-4 pl-8 text-sm">{transaction.category}</td>
                                <td className="py-3 px-4 text-sm">{transaction.label || '-'}</td>
                                <td className="py-3 px-4 text-right font-semibold text-green-700">
                                  {formatCurrency(transaction.income)}
                                </td>
                                <td className="py-3 px-4 text-center">
                                  <Button
                                    variant="secondary"
                                    onClick={() => handleModify([transaction.id], 'revenue')}
                                  >
                                    Modifier
                                  </Button>
                                </td>
                              </tr>
                            ))}
                          </React.Fragment>
                        ))}
                      <tr className="border-t-2 border-gray-300 bg-green-50 font-semibold">
                        <td colSpan={2} className="py-3 px-4">TOTAL RECETTES</td>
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
      )}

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

          <Input
            type="text"
            label="Libellé (optionnel)"
            value={formData.label || ''}
            onChange={(e) => setFormData({ ...formData, label: e.target.value })}
            placeholder="Description de la transaction"
          />

          <Input
            type="text"
            label="Pôle (optionnel)"
            value={formData.pole || ''}
            onChange={(e) => setFormData({ ...formData, pole: e.target.value })}
            placeholder="Pôle ou département"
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

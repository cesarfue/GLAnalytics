import React, { useState, useEffect } from 'react';
import { Card } from '../components/Card';
import { Transaction, Project } from '../types';
import { transactionsService } from '../services/transactions.service';
import { projectsService } from '../services/projects.service';

interface MonthlyRow {
  id: string;
  type: 'forecast' | 'planned';
  category: string;
  label: string;
  projectName?: string;
  monthlyAmounts: Map<string, number>; // key: YYYY-MM, value: montant
  isExpense: boolean;
}

export const CashFlow: React.FC = () => {
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [projects, setProjects] = useState<Project[]>([]);
  const [selectedProjectId, setSelectedProjectId] = useState<number | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState('');
  const [currentBalance, setCurrentBalance] = useState<number>(0);

  useEffect(() => {
    loadData();
    // Charger le solde actuel depuis le localStorage
    const savedBalance = localStorage.getItem('currentBankBalance');
    if (savedBalance) {
      setCurrentBalance(parseFloat(savedBalance));
    }
  }, []);

  const loadData = async () => {
    try {
      const [transactionsData, projectsData] = await Promise.all([
        transactionsService.getAll(),
        projectsService.getAll(),
      ]);
      setTransactions(transactionsData);
      setProjects(projectsData);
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

  const formatMonth = (monthKey: string) => {
    const [year, month] = monthKey.split('-');
    const date = new Date(parseInt(year), parseInt(month) - 1);
    return date.toLocaleDateString('fr-FR', { month: 'short', year: '2-digit' });
  };

  const filteredTransactions = selectedProjectId
    ? transactions.filter(t => t.projectId === selectedProjectId)
    : transactions;

  // Calculer les lignes et colonnes
  const { rows, rowGroups, months, monthlyTotals, monthlyBalances } = React.useMemo(() => {
    const monthSet = new Set<string>();
    const rowsMap = new Map<string, MonthlyRow>();

    // Trier les transactions par type et créer les lignes
    filteredTransactions.forEach(transaction => {
      const date = new Date(transaction.date);
      const monthKey = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}`;
      monthSet.add(monthKey);

      const isExpense = transaction.expense > 0;
      const amount = isExpense ? transaction.expense : transaction.income;

      if (transaction.kind === 'forecast') {
        // Budgets prévisionnels : grouper par projet et type (dépense/recette)
        const project = projects.find(p => p.id === transaction.projectId);
        const expenseType = isExpense ? 'expense' : 'revenue';
        const rowKey = `forecast-${transaction.projectId || 'none'}-${expenseType}`;

        if (!rowsMap.has(rowKey)) {
          rowsMap.set(rowKey, {
            id: rowKey,
            type: 'forecast',
            category: 'Prévisionnel',
            label: '',
            projectName: project?.name || 'Sans projet',
            monthlyAmounts: new Map(),
            isExpense,
          });
        }

        const row = rowsMap.get(rowKey)!;
        const currentAmount = row.monthlyAmounts.get(monthKey) || 0;
        row.monthlyAmounts.set(monthKey, currentAmount + amount);
      } else if (transaction.kind === 'planned') {
        // Transactions planifiées : grouper par libellé et type (dépense/recette)
        const label = transaction.label || `Transaction ${transaction.id}`;
        const expenseType = isExpense ? 'expense' : 'revenue';
        const rowKey = `planned-${label}-${expenseType}`;

        if (!rowsMap.has(rowKey)) {
          rowsMap.set(rowKey, {
            id: rowKey,
            type: 'planned',
            category: transaction.category,
            label: label,
            projectName: projects.find(p => p.id === transaction.projectId)?.name,
            monthlyAmounts: new Map(),
            isExpense,
          });
        }

        const row = rowsMap.get(rowKey)!;
        const currentAmount = row.monthlyAmounts.get(monthKey) || 0;
        row.monthlyAmounts.set(monthKey, currentAmount + amount);
      }
    });

    // Trier les mois par ordre chronologique
    const sortedMonths = Array.from(monthSet).sort();

    // Séparer les lignes en 4 groupes
    const allRowsArray = Array.from(rowsMap.values());

    // Recettes prévisionnelles
    const revenueForecastRows = allRowsArray
      .filter(r => !r.isExpense && r.type === 'forecast')
      .sort((a, b) => (a.projectName || '').localeCompare(b.projectName || ''));

    // Recettes planifiées
    const revenuePlannedRows = allRowsArray
      .filter(r => !r.isExpense && r.type === 'planned')
      .sort((a, b) => a.label.localeCompare(b.label));

    // Dépenses prévisionnelles
    const expenseForecastRows = allRowsArray
      .filter(r => r.isExpense && r.type === 'forecast')
      .sort((a, b) => (a.projectName || '').localeCompare(b.projectName || ''));

    // Dépenses planifiées
    const expensePlannedRows = allRowsArray
      .filter(r => r.isExpense && r.type === 'planned')
      .sort((a, b) => a.label.localeCompare(b.label));

    const rowGroups = {
      revenueForecast: revenueForecastRows,
      revenuePlanned: revenuePlannedRows,
      expenseForecast: expenseForecastRows,
      expensePlanned: expensePlannedRows,
    };

    const allRows = [
      ...revenueForecastRows,
      ...revenuePlannedRows,
      ...expenseForecastRows,
      ...expensePlannedRows,
    ];

    // Calculer les totaux par mois
    const totals = new Map<string, { expense: number; income: number }>();
    sortedMonths.forEach(month => {
      let monthExpense = 0;
      let monthIncome = 0;

      allRows.forEach(row => {
        const amount = row.monthlyAmounts.get(month) || 0;
        if (row.isExpense) {
          monthExpense += amount;
        } else {
          monthIncome += amount;
        }
      });

      totals.set(month, { expense: monthExpense, income: monthIncome });
    });

    // Calculer le solde cumulé mois par mois en partant du solde actuel
    const balances = new Map<string, number>();
    let runningBalance = currentBalance;
    sortedMonths.forEach(month => {
      const monthTotals = totals.get(month);
      if (monthTotals) {
        runningBalance = runningBalance + monthTotals.income - monthTotals.expense;
        balances.set(month, runningBalance);
      }
    });

    return {
      rows: allRows,
      rowGroups,
      months: sortedMonths,
      monthlyTotals: totals,
      monthlyBalances: balances,
    };
  }, [filteredTransactions, projects, currentBalance]);

  if (isLoading) {
    return (
      <div className="flex items-center justify-center py-12">
        <div className="text-gray-600">Chargement du plan de trésorerie...</div>
      </div>
    );
  }

  const selectedProject = projects.find(p => p.id === selectedProjectId);

  return (
    <div>
      <div className="flex justify-between items-center mb-6">
        <h1 className="text-3xl font-bold text-gray-800">Plan de trésorerie</h1>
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
            {projects
              .filter(p => p.status === 'active')
              .filter((project, index, self) => {
                // Dédupliquer par ID
                return index === self.findIndex(p => p.id === project.id);
              })
              .map((project) => (
                <option key={project.id} value={project.id}>
                  {project.name} ({project.year})
                </option>
              ))}
          </select>
        </div>
      </Card>

      <Card>
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b-2 border-gray-300">
                <th className="text-left py-3 px-3 font-semibold text-gray-700 sticky left-0 bg-white z-10 min-w-[250px]">
                  Mouvement
                </th>
                {months.map((month) => (
                  <th key={month} className="text-right py-3 px-3 font-semibold text-gray-700 min-w-[100px]">
                    {formatMonth(month)}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {rows.length === 0 ? (
                <tr>
                  <td colSpan={months.length + 1} className="text-center py-8 text-gray-500">
                    Aucun mouvement
                  </td>
                </tr>
              ) : (
                <>
                  {/* Ligne de solde en fin de mois */}
                  <tr className="bg-blue-50 font-bold border-b-2 border-blue-300">
                    <td className="py-3 px-3 sticky left-0 bg-blue-50">SOLDE FIN DE MOIS</td>
                    {months.map((month) => {
                      const balance = monthlyBalances.get(month);
                      return (
                        <td
                          key={month}
                          className={`py-3 px-3 text-right text-lg ${
                            balance !== undefined && balance >= 0 ? 'text-blue-600' : 'text-orange-600'
                          }`}
                        >
                          {balance !== undefined ? formatCurrency(balance) : formatCurrency(currentBalance)}
                        </td>
                      );
                    })}
                  </tr>

                  {/* TITRE: RECETTES */}
                  {(rowGroups.revenueForecast.length > 0 || rowGroups.revenuePlanned.length > 0) && (
                    <tr className="bg-green-200 border-t-2 border-green-400">
                      <td colSpan={months.length + 1} className="py-3 px-3 font-bold text-green-900 uppercase text-base">
                        RECETTES
                      </td>
                    </tr>
                  )}

                  {/* Sous-titre: Prévisionnel */}
                  {rowGroups.revenueForecast.length > 0 && (
                    <>
                      <tr className="bg-green-50">
                        <td colSpan={months.length + 1} className="py-2 px-6 font-semibold text-green-700 text-sm">
                          Prévisionnel
                        </td>
                      </tr>
                      {rowGroups.revenueForecast.map((row) => (
                        <tr key={row.id} className="border-b border-gray-100 hover:bg-gray-50">
                          <td className="py-2 px-3 sticky left-0 bg-white">
                            <div className="font-medium text-gray-800 pl-6">
                              {row.projectName || 'Sans projet'}
                            </div>
                            <div className="text-xs text-gray-500 pl-6">{row.category}</div>
                          </td>
                          {months.map((month) => {
                            const amount = row.monthlyAmounts.get(month) || 0;
                            return (
                              <td
                                key={month}
                                className={`py-2 px-3 text-right font-medium ${
                                  amount === 0 ? 'text-gray-300' : 'text-green-600'
                                }`}
                              >
                                {amount > 0 ? formatCurrency(amount) : '-'}
                              </td>
                            );
                          })}
                        </tr>
                      ))}
                    </>
                  )}

                  {/* Sous-titre: Planifié */}
                  {rowGroups.revenuePlanned.length > 0 && (
                    <>
                      <tr className="bg-green-50">
                        <td colSpan={months.length + 1} className="py-2 px-6 font-semibold text-green-700 text-sm">
                          Planifié
                        </td>
                      </tr>
                      {rowGroups.revenuePlanned.map((row) => (
                        <tr key={row.id} className="border-b border-gray-100 hover:bg-gray-50">
                          <td className="py-2 px-3 sticky left-0 bg-white">
                            <div className="font-medium text-gray-800 pl-6">
                              {row.label} {row.projectName && <span className="text-gray-500 text-xs">({row.projectName})</span>}
                            </div>
                            <div className="text-xs text-gray-500 pl-6">{row.category}</div>
                          </td>
                          {months.map((month) => {
                            const amount = row.monthlyAmounts.get(month) || 0;
                            return (
                              <td
                                key={month}
                                className={`py-2 px-3 text-right font-medium ${
                                  amount === 0 ? 'text-gray-300' : 'text-green-600'
                                }`}
                              >
                                {amount > 0 ? formatCurrency(amount) : '-'}
                              </td>
                            );
                          })}
                        </tr>
                      ))}
                    </>
                  )}

                  {/* Ligne de totaux des recettes */}
                  <tr className="bg-green-50 font-semibold border-t-2 border-green-300">
                    <td className="py-3 px-3 sticky left-0 bg-green-50">TOTAL RECETTES</td>
                    {months.map((month) => {
                      const total = monthlyTotals.get(month);
                      return (
                        <td key={month} className="py-3 px-3 text-right text-green-700">
                          {total ? formatCurrency(total.income) : '-'}
                        </td>
                      );
                    })}
                  </tr>

                  {/* TITRE: DÉPENSES */}
                  {(rowGroups.expenseForecast.length > 0 || rowGroups.expensePlanned.length > 0) && (
                    <tr className="bg-red-200 border-t-2 border-red-400">
                      <td colSpan={months.length + 1} className="py-3 px-3 font-bold text-red-900 uppercase text-base">
                        DÉPENSES
                      </td>
                    </tr>
                  )}

                  {/* Sous-titre: Prévisionnel */}
                  {rowGroups.expenseForecast.length > 0 && (
                    <>
                      <tr className="bg-red-50">
                        <td colSpan={months.length + 1} className="py-2 px-6 font-semibold text-red-700 text-sm">
                          Prévisionnel
                        </td>
                      </tr>
                      {rowGroups.expenseForecast.map((row) => (
                        <tr key={row.id} className="border-b border-gray-100 hover:bg-gray-50">
                          <td className="py-2 px-3 sticky left-0 bg-white">
                            <div className="font-medium text-gray-800 pl-6">
                              {row.projectName || 'Sans projet'}
                            </div>
                            <div className="text-xs text-gray-500 pl-6">{row.category}</div>
                          </td>
                          {months.map((month) => {
                            const amount = row.monthlyAmounts.get(month) || 0;
                            return (
                              <td
                                key={month}
                                className={`py-2 px-3 text-right font-medium ${
                                  amount === 0 ? 'text-gray-300' : 'text-red-600'
                                }`}
                              >
                                {amount > 0 ? formatCurrency(amount) : '-'}
                              </td>
                            );
                          })}
                        </tr>
                      ))}
                    </>
                  )}

                  {/* Sous-titre: Planifié */}
                  {rowGroups.expensePlanned.length > 0 && (
                    <>
                      <tr className="bg-red-50">
                        <td colSpan={months.length + 1} className="py-2 px-6 font-semibold text-red-700 text-sm">
                          Planifié
                        </td>
                      </tr>
                      {rowGroups.expensePlanned.map((row) => (
                        <tr key={row.id} className="border-b border-gray-100 hover:bg-gray-50">
                          <td className="py-2 px-3 sticky left-0 bg-white">
                            <div className="font-medium text-gray-800 pl-6">
                              {row.label} {row.projectName && <span className="text-gray-500 text-xs">({row.projectName})</span>}
                            </div>
                            <div className="text-xs text-gray-500 pl-6">{row.category}</div>
                          </td>
                          {months.map((month) => {
                            const amount = row.monthlyAmounts.get(month) || 0;
                            return (
                              <td
                                key={month}
                                className={`py-2 px-3 text-right font-medium ${
                                  amount === 0 ? 'text-gray-300' : 'text-red-600'
                                }`}
                              >
                                {amount > 0 ? formatCurrency(amount) : '-'}
                              </td>
                            );
                          })}
                        </tr>
                      ))}
                    </>
                  )}

                  {/* Ligne de totaux des dépenses */}
                  <tr className="bg-red-50 font-semibold border-t-2 border-red-300">
                    <td className="py-3 px-3 sticky left-0 bg-red-50">TOTAL DÉPENSES</td>
                    {months.map((month) => {
                      const total = monthlyTotals.get(month);
                      return (
                        <td key={month} className="py-3 px-3 text-right text-red-700">
                          {total ? formatCurrency(total.expense) : '-'}
                        </td>
                      );
                    })}
                  </tr>
                </>
              )}
            </tbody>
          </table>
        </div>
      </Card>

      {selectedProject && (
        <div className="mt-4 text-sm text-gray-600">
          Vue filtrée pour : {selectedProject.name} ({selectedProject.year})
        </div>
      )}
    </div>
  );
};

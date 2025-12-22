import React, { useState, useEffect } from "react";
import { Card } from "../components/Card";
import { Button } from "../components/Button";
import { Input } from "../components/Input";
import { Modal } from "../components/Modal";
import { Transaction, Project, Category, CreateTransactionDto } from "../types";
import { transactionsService } from "../services/transactions.service";
import { projectsService } from "../services/projects.service";
import { categoriesService } from "../services/categories.service";

export const Transactions: React.FC = () => {
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [projects, setProjects] = useState<Project[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState("");
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingTransaction, setEditingTransaction] =
    useState<Transaction | null>(null);
  const [currentBalance, setCurrentBalance] = useState<number>(0);
  const [isEditingBalance, setIsEditingBalance] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const [sortOrder, setSortOrder] = useState<"asc" | "desc">("desc"); // 'desc' pour afficher les plus récentes en premier
  const [transactionType, setTransactionType] = useState<"income" | "expense">(
    "expense",
  ); // Type de transaction à créer
  const [showCompleted, setShowCompleted] = useState(false); // Afficher les transactions validées ou prévues
  const [filterProjectId, setFilterProjectId] = useState<number | null>(null);
  const [filterPole, setFilterPole] = useState("");
  const [filterCategory, setFilterCategory] = useState("");

  const [formData, setFormData] = useState<CreateTransactionDto>({
    date: new Date().toISOString().split("T")[0],
    balance: 0,
    income: 0,
    expense: 0,
    category: "",
    projectId: undefined,
    label: "",
    reference: "",
    comment: "",
    completed: false,
  });

  useEffect(() => {
    loadData();
    // Charger le solde actuel depuis le localStorage
    const savedBalance = localStorage.getItem("currentBankBalance");
    if (savedBalance) {
      setCurrentBalance(parseFloat(savedBalance));
    }
  }, []);

  const loadData = async () => {
    try {
      const [transactionsData, projectsData, categoriesData] =
        await Promise.all([
          transactionsService.getAll(),
          projectsService.getAll(),
          categoriesService.getAll(),
        ]);
      setTransactions(transactionsData);
      setProjects(projectsData);
      setCategories(categoriesData);
    } catch (err: any) {
      setError(
        err.response?.data?.message || "Échec du chargement des données",
      );
    } finally {
      setIsLoading(false);
    }
  };

  const handleSaveBalance = () => {
    localStorage.setItem("currentBankBalance", currentBalance.toString());
    setIsEditingBalance(false);
  };

  const handleCreateOrUpdate = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");

    try {
      if (editingTransaction) {
        await transactionsService.update(editingTransaction.id, formData);
      } else {
        await transactionsService.create(formData);
      }

      setIsModalOpen(false);
      setEditingTransaction(null);
      setFormData({
        date: new Date().toISOString().split("T")[0],
        balance: 0,
        income: 0,
        expense: 0,
        category: "",
        projectId: undefined,
        label: "",
        reference: "",
        comment: "",
        completed: false,
      });
      loadData();
    } catch (err: any) {
      setError(
        err.response?.data?.message ||
          `Échec ${editingTransaction ? "de la modification" : "de la création"} de la transaction`,
      );
    }
  };

  const handleEdit = (transaction: Transaction) => {
    setEditingTransaction(transaction);
    // Déterminer le type de transaction selon income/expense
    setTransactionType(transaction.income > 0 ? "income" : "expense");
    setFormData({
      date: transaction.date,
      balance: transaction.balance,
      income: transaction.income,
      expense: transaction.expense,
      category: transaction.category,
      projectId: transaction.projectId,
      label: transaction.label || "",
      reference: transaction.reference || "",
      comment: transaction.comment || "",
      completed: transaction.completed,
    });
    setIsModalOpen(true);
  };

  const handleCancelEdit = () => {
    setEditingTransaction(null);
    setIsModalOpen(false);
    setFormData({
      date: new Date().toISOString().split("T")[0],
      balance: 0,
      income: 0,
      expense: 0,
      category: "",
      projectId: undefined,
      label: "",
      reference: "",
      comment: "",
      completed: false,
    });
  };

  const handleDeleteTransaction = async (id: number) => {
    if (
      !window.confirm("Êtes-vous sûr de vouloir supprimer cette transaction ?")
    )
      return;

    try {
      await transactionsService.delete(id);
      loadData();
    } catch (err: any) {
      setError(
        err.response?.data?.message ||
          "Échec de la suppression de la transaction",
      );
    }
  };

  const handleValidateTransaction = async (transaction: Transaction) => {
    if (
      !window.confirm(
        "Êtes-vous sûr de vouloir valider cette transaction et l'envoyer vers Paheko ?",
      )
    )
      return;

    try {
      // Marquer la transaction comme complétée
      await transactionsService.update(transaction.id, {
        ...transaction,
        completed: true,
      });
      loadData();
    } catch (err: any) {
      setError(
        err.response?.data?.message ||
          "Échec de la validation de la transaction",
      );
    }
  };

  const formatCurrency = (value: number) => {
    return new Intl.NumberFormat("fr-FR", {
      style: "currency",
      currency: "EUR",
    }).format(value);
  };

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString("fr-FR");
  };

  // Filtrer et calculer les soldes pour chaque transaction PLANIFIÉE (affichées individuellement)
  const plannedTransactionsWithBalance = React.useMemo(() => {
    // Seulement les transactions planifiées, filtrées selon le statut de validation
    let filtered = transactions.filter(
      (t) => t.kind === "planned" && t.completed === showCompleted
    );

    // Appliquer les filtres
    if (filterProjectId) {
      filtered = filtered.filter((t) => t.projectId === filterProjectId);
    }
    if (filterPole.trim()) {
      filtered = filtered.filter((t) =>
        t.pole?.toLowerCase().includes(filterPole.toLowerCase())
      );
    }
    if (filterCategory.trim()) {
      filtered = filtered.filter((t) =>
        t.category.toLowerCase().includes(filterCategory.toLowerCase())
      );
    }

    // Filtrer selon la recherche
    if (searchQuery.trim()) {
      const query = searchQuery.toLowerCase();
      filtered = filtered.filter((transaction) => {
        const projectName =
          projects.find((p) => p.id === transaction.projectId)?.name || "";
        return (
          transaction.category.toLowerCase().includes(query) ||
          (transaction.label &&
            transaction.label.toLowerCase().includes(query)) ||
          (transaction.reference &&
            transaction.reference.toLowerCase().includes(query)) ||
          (transaction.comment &&
            transaction.comment.toLowerCase().includes(query)) ||
          (transaction.pole &&
            transaction.pole.toLowerCase().includes(query)) ||
          projectName.toLowerCase().includes(query)
        );
      });
    }

    // Trier par date
    return [...filtered].sort(
      (a, b) => new Date(a.date).getTime() - new Date(b.date).getTime(),
    );
  }, [
    transactions,
    searchQuery,
    projects,
    showCompleted,
    filterProjectId,
    filterPole,
    filterCategory,
  ]);

  // Grouper les transactions PRÉVISIONNELLES par projet (2 lignes par projet : recettes et dépenses)
  const forecastTransactionsGroupedByProject = React.useMemo(() => {
    // Seulement les transactions prévisionnelles
    let filtered = transactions.filter((t) => t.kind === "forecast");

    // Appliquer les filtres
    if (filterProjectId) {
      filtered = filtered.filter((t) => t.projectId === filterProjectId);
    }
    if (filterPole.trim()) {
      filtered = filtered.filter((t) =>
        t.pole?.toLowerCase().includes(filterPole.toLowerCase())
      );
    }
    if (filterCategory.trim()) {
      filtered = filtered.filter((t) =>
        t.category.toLowerCase().includes(filterCategory.toLowerCase())
      );
    }

    // Filtrer selon la recherche
    if (searchQuery.trim()) {
      const query = searchQuery.toLowerCase();
      filtered = filtered.filter((transaction) => {
        const projectName =
          projects.find((p) => p.id === transaction.projectId)?.name || "";
        return (
          transaction.category.toLowerCase().includes(query) ||
          (transaction.label &&
            transaction.label.toLowerCase().includes(query)) ||
          (transaction.reference &&
            transaction.reference.toLowerCase().includes(query)) ||
          (transaction.comment &&
            transaction.comment.toLowerCase().includes(query)) ||
          (transaction.pole &&
            transaction.pole.toLowerCase().includes(query)) ||
          projectName.toLowerCase().includes(query)
        );
      });
    }

    // Grouper par projet
    const projectGroups = new Map<number | null, {
      projectId: number | null;
      projectName: string;
      date: string;
      totalIncome: number;
      totalExpense: number;
      kind: 'forecast' | 'planned';
      transactionIds: number[];
    }>();

    filtered.forEach((transaction) => {
      const projectId = transaction.projectId || null;

      if (!projectGroups.has(projectId)) {
        const project = projects.find((p) => p.id === projectId);
        projectGroups.set(projectId, {
          projectId,
          projectName: project?.name || 'Sans projet',
          date: transaction.date,
          totalIncome: 0,
          totalExpense: 0,
          kind: transaction.kind,
          transactionIds: [],
        });
      }

      const group = projectGroups.get(projectId)!;
      group.totalIncome += transaction.income;
      group.totalExpense += transaction.expense;
      group.transactionIds.push(transaction.id);
    });

    // Convertir en tableau de lignes (2 lignes par projet)
    const rows: any[] = [];

    // Trier les groupes par date
    const sortedGroups = Array.from(projectGroups.values()).sort(
      (a, b) => new Date(a.date).getTime() - new Date(b.date).getTime(),
    );

    let runningBalance = currentBalance;

    sortedGroups.forEach((group) => {
      // Ligne pour les recettes
      if (group.totalIncome > 0) {
        const balanceAfterIncome = runningBalance + group.totalIncome;
        rows.push({
          id: `${group.projectId}-income`,
          projectId: group.projectId,
          projectName: group.projectName,
          date: group.date,
          type: 'Recette',
          income: group.totalIncome,
          expense: 0,
          kind: group.kind,
          calculatedBalance: runningBalance,
          transactionIds: group.transactionIds,
        });
        runningBalance = balanceAfterIncome;
      }

      // Ligne pour les dépenses
      if (group.totalExpense > 0) {
        const balanceAfterExpense = runningBalance - group.totalExpense;
        rows.push({
          id: `${group.projectId}-expense`,
          projectId: group.projectId,
          projectName: group.projectName,
          date: group.date,
          type: 'Dépense',
          income: 0,
          expense: group.totalExpense,
          kind: group.kind,
          calculatedBalance: runningBalance,
          transactionIds: group.transactionIds,
        });
        runningBalance = balanceAfterExpense;
      }
    });

    // Appliquer le tri selon l'ordre sélectionné
    return sortOrder === "asc" ? rows.reverse() : rows;
  }, [
    transactions,
    currentBalance,
    searchQuery,
    sortOrder,
    projects,
    filterProjectId,
    filterPole,
    filterCategory,
  ]);

  // Combiner les transactions planifiées et prévisionnelles groupées, et calculer les soldes
  const allTransactionsWithBalance = React.useMemo(() => {
    const combined: any[] = [];

    // Ajouter les transactions planifiées
    plannedTransactionsWithBalance.forEach((t) => {
      combined.push({
        ...t,
        isGrouped: false,
      });
    });

    // Ajouter les transactions prévisionnelles groupées
    forecastTransactionsGroupedByProject.forEach((row) => {
      combined.push({
        ...row,
        isGrouped: true,
      });
    });

    // Trier par date
    const sorted = combined.sort(
      (a, b) => new Date(a.date).getTime() - new Date(b.date).getTime()
    );

    // Calculer les soldes
    let runningBalance = currentBalance;
    const withBalances = sorted.map((item) => {
      const calculatedBalance = runningBalance;

      if (item.isGrouped) {
        // Pour les lignes groupées, utiliser income ou expense
        runningBalance = runningBalance - (item.expense || 0) + (item.income || 0);
      } else {
        // Pour les transactions individuelles
        runningBalance = runningBalance - item.expense + item.income;
      }

      return {
        ...item,
        calculatedBalance,
      };
    });

    // Appliquer le tri selon l'ordre sélectionné
    return sortOrder === "asc" ? withBalances.reverse() : withBalances;
  }, [
    plannedTransactionsWithBalance,
    forecastTransactionsGroupedByProject,
    currentBalance,
    sortOrder,
  ]);

  // Extraire les pôles et catégories uniques pour les filtres
  const uniquePoles = React.useMemo(() => {
    const poles = new Set<string>();
    transactions.forEach((t) => {
      if (t.pole) poles.add(t.pole);
    });
    return Array.from(poles).sort();
  }, [transactions]);

  const uniqueCategories = React.useMemo(() => {
    const cats = new Set<string>();
    transactions.forEach((t) => {
      if (t.category) cats.add(t.category);
    });
    return Array.from(cats).sort();
  }, [transactions]);

  if (isLoading) {
    return (
      <div className="flex items-center justify-center py-12">
        <div className="text-gray-600">Chargement des transactions...</div>
      </div>
    );
  }

  return (
    <div>
      <div className="flex justify-between items-center mb-6">
        <h1 className="text-3xl font-bold text-gray-800">Transactions</h1>
        <div className="flex gap-2">
          <Button
            onClick={() => {
              setTransactionType("income");
              setIsModalOpen(true);
            }}
            className="bg-green-600 hover:bg-green-700"
          >
            Nouvelle recette
          </Button>
          <Button
            onClick={() => {
              setTransactionType("expense");
              setIsModalOpen(true);
            }}
            className="bg-red-600 hover:bg-red-700"
          >
            Nouvelle dépense
          </Button>
        </div>
      </div>

      {/* Encart solde actuel */}
      <Card className="mb-6 bg-gradient-to-r from-blue-50 to-blue-100 border-blue-200">
        <div className="flex items-center justify-between">
          <div>
            <h3 className="text-sm font-medium text-gray-600 mb-1">
              Solde actuel du compte bancaire
            </h3>
            {isEditingBalance ? (
              <div className="flex items-center gap-2">
                <input
                  type="number"
                  step="0.01"
                  value={currentBalance}
                  onChange={(e) =>
                    setCurrentBalance(parseFloat(e.target.value) || 0)
                  }
                  className="px-3 py-2 border border-gray-300 rounded-lg w-48"
                  autoFocus
                />
                <Button
                  onClick={handleSaveBalance}
                  className="text-sm px-3 py-1"
                >
                  Enregistrer
                </Button>
                <Button
                  variant="secondary"
                  onClick={() => setIsEditingBalance(false)}
                  className="text-sm px-3 py-1"
                >
                  Annuler
                </Button>
              </div>
            ) : (
              <div className="flex items-center gap-3">
                <p className="text-3xl font-bold text-blue-600">
                  {formatCurrency(currentBalance)}
                </p>
                <Button
                  variant="secondary"
                  onClick={() => setIsEditingBalance(true)}
                  className="text-sm px-3 py-1"
                >
                  Modifier
                </Button>
              </div>
            )}
          </div>
          <div className="text-sm text-gray-500">
            Ce solde servira de base pour calculer les soldes prévisionnels de
            chaque transaction
          </div>
        </div>
      </Card>

      {/* Recherche et filtres */}
      <Card className="mb-6">
        <div className="space-y-4">
          {/* Première ligne : Recherche, Statut, Tri */}
          <div className="flex items-center gap-4">
            <div className="flex-1">
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Rechercher
              </label>
              <input
                type="text"
                placeholder="Rechercher par catégorie, libellé, pôle, référence, commentaire ou projet..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary-500"
              />
            </div>
            <div className="w-48">
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Statut
              </label>
              <select
                value={showCompleted ? "completed" : "pending"}
                onChange={(e) => setShowCompleted(e.target.value === "completed")}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary-500"
              >
                <option value="pending">Transactions prévues</option>
                <option value="completed">Transactions validées</option>
              </select>
            </div>
            <div className="w-48">
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Tri par date
              </label>
              <select
                value={sortOrder}
                onChange={(e) => setSortOrder(e.target.value as "asc" | "desc")}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary-500"
              >
                <option value="desc">Plus proches</option>
                <option value="asc">Plus lointaines</option>
              </select>
            </div>
          </div>

          {/* Deuxième ligne : Filtres Projet, Pôle, Catégorie */}
          <div className="flex items-center gap-4">
            <div className="flex-1">
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Projet
              </label>
              <select
                value={filterProjectId || ""}
                onChange={(e) => setFilterProjectId(e.target.value ? parseInt(e.target.value) : null)}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary-500"
              >
                <option value="">Tous les projets</option>
                {projects.map((project) => (
                  <option key={project.id} value={project.id}>
                    {project.name} ({project.year})
                  </option>
                ))}
              </select>
            </div>
            <div className="flex-1">
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Pôle
              </label>
              <select
                value={filterPole}
                onChange={(e) => setFilterPole(e.target.value)}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary-500"
              >
                <option value="">Tous les pôles</option>
                {uniquePoles.map((pole) => (
                  <option key={pole} value={pole}>
                    {pole}
                  </option>
                ))}
              </select>
            </div>
            <div className="flex-1">
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Catégorie
              </label>
              <select
                value={filterCategory}
                onChange={(e) => setFilterCategory(e.target.value)}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary-500"
              >
                <option value="">Toutes les catégories</option>
                {uniqueCategories.map((cat) => (
                  <option key={cat} value={cat}>
                    {cat}
                  </option>
                ))}
              </select>
            </div>
          </div>
        </div>
      </Card>

      {error && (
        <div className="bg-red-50 text-red-600 px-4 py-3 rounded-lg mb-6">
          {error}
        </div>
      )}

      <Modal
        isOpen={isModalOpen}
        onClose={handleCancelEdit}
        title={
          editingTransaction
            ? "Modifier la transaction"
            : transactionType === "income"
              ? "Créer une nouvelle recette"
              : "Créer une nouvelle dépense"
        }
      >
        <form onSubmit={handleCreateOrUpdate} className="space-y-4">
          <div className="grid grid-cols-2 gap-4">
            <Input
              type="date"
              label="Date"
              value={formData.date}
              onChange={(e) =>
                setFormData({ ...formData, date: e.target.value })
              }
              required
            />
            <Input
              type="number"
              step="0.01"
              label={
                transactionType === "income"
                  ? "Montant de la recette"
                  : "Montant de la dépense"
              }
              value={
                transactionType === "income"
                  ? formData.income
                  : formData.expense
              }
              onChange={(e) => {
                const amount = parseFloat(e.target.value) || 0;
                if (transactionType === "income") {
                  setFormData({ ...formData, income: amount, expense: 0 });
                } else {
                  setFormData({ ...formData, expense: amount, income: 0 });
                }
              }}
              required
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Catégorie
            </label>
            <select
              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary-500"
              value={formData.category}
              onChange={(e) =>
                setFormData({ ...formData, category: e.target.value })
              }
              required
            >
              <option value="">Sélectionner une catégorie</option>
              {categories
                .filter((category) => {
                  // Filtrer selon le type de transaction
                  // Classe 6 pour les dépenses, classe 7 pour les recettes
                  const code = category.code;
                  if (transactionType === "expense") {
                    return code.startsWith("6");
                  } else {
                    return code.startsWith("7");
                  }
                })
                .map((category) => (
                  <option
                    key={category.id}
                    value={`${category.code} - ${category.label}`}
                  >
                    {category.code} - {category.label}
                  </option>
                ))}
            </select>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Projet
            </label>
            <select
              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary-500"
              value={formData.projectId || ""}
              onChange={(e) =>
                setFormData({
                  ...formData,
                  projectId: e.target.value
                    ? parseInt(e.target.value)
                    : undefined,
                })
              }
            >
              <option value="">Aucun projet</option>
              {projects.map((project) => (
                <option key={project.id} value={project.id}>
                  {project.name} ({project.year})
                </option>
              ))}
            </select>
          </div>

          <Input
            label="Libellé"
            value={formData.label}
            onChange={(e) =>
              setFormData({ ...formData, label: e.target.value })
            }
            placeholder="Laisser vide pour une transaction prévisionnelle"
          />

          <div className="grid grid-cols-2 gap-4">
            <Input
              label="Référence"
              value={formData.reference}
              onChange={(e) =>
                setFormData({ ...formData, reference: e.target.value })
              }
              placeholder="Référence de la transaction"
            />
            <Input
              label="Commentaire"
              value={formData.comment}
              onChange={(e) =>
                setFormData({ ...formData, comment: e.target.value })
              }
              placeholder="Commentaire optionnel"
            />
          </div>

          <div className="flex justify-between items-center pt-4">
            <div className="text-sm text-gray-600">
              {formData.label ? (
                <span className="text-green-600 font-medium">
                  ✓ Transaction planifiée
                </span>
              ) : (
                <span className="text-blue-600 font-medium">
                  ~ Transaction prévisionnelle
                </span>
              )}
            </div>
            <div className="flex gap-2">
              <Button type="submit">
                {editingTransaction
                  ? "Modifier la transaction"
                  : "Créer la transaction"}
              </Button>
              {editingTransaction && (
                <Button
                  type="button"
                  variant="secondary"
                  onClick={handleCancelEdit}
                >
                  Annuler
                </Button>
              )}
            </div>
          </div>
        </form>
      </Modal>

      <Card>
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead>
              <tr className="border-b border-gray-200">
                <th className="text-left py-3 px-4 font-semibold text-gray-700">Date</th>
                <th className="text-left py-3 px-4 font-semibold text-gray-700">Projet</th>
                <th className="text-left py-3 px-4 font-semibold text-gray-700">Libellé/Type</th>
                <th className="text-left py-3 px-4 font-semibold text-gray-700">Catégorie</th>
                <th className="text-left py-3 px-4 font-semibold text-gray-700">Pôle</th>
                <th className="text-left py-3 px-4 font-semibold text-gray-700">Statut</th>
                <th className="text-right py-3 px-4 font-semibold text-gray-700">Recette</th>
                <th className="text-right py-3 px-4 font-semibold text-gray-700">Dépense</th>
                <th className="text-right py-3 px-4 font-semibold text-gray-700">Solde</th>
                <th className="text-right py-3 px-4 font-semibold text-gray-700">Actions</th>
              </tr>
            </thead>
            <tbody>
              {allTransactionsWithBalance.length === 0 ? (
                <tr>
                  <td colSpan={10} className="text-center py-8 text-gray-500">
                    Aucune transaction. Créez-en une pour commencer.
                  </td>
                </tr>
              ) : (
                allTransactionsWithBalance.map((row: any) => (
                  <tr
                    key={row.id}
                    className={`border-b border-gray-100 hover:bg-gray-50 ${row.isGrouped ? 'bg-blue-50' : ''}`}
                  >
                    <td className="py-3 px-4 text-sm">
                      {formatDate(row.date)}
                    </td>
                    <td className="py-3 px-4 text-sm">
                      {row.isGrouped ? row.projectName : (row.project?.name || "-")}
                    </td>
                    <td className="py-3 px-4 text-sm">
                      {row.isGrouped ? (
                        <span className={`px-2 py-1 rounded text-xs font-medium ${
                          row.type === 'Recette' ? 'bg-green-100 text-green-700' : 'bg-red-100 text-red-700'
                        }`}>
                          {row.type}
                        </span>
                      ) : (
                        row.label || <span className="text-gray-400 italic">-</span>
                      )}
                    </td>
                    <td className="py-3 px-4 text-sm">
                      {row.isGrouped ? '-' : row.category}
                    </td>
                    <td className="py-3 px-4 text-sm">
                      {row.isGrouped ? '-' : (row.pole || '-')}
                    </td>
                    <td className="py-3 px-4 text-sm">
                      <span className={`px-2 py-1 rounded text-xs font-medium ${
                        row.kind === 'forecast' ? 'bg-blue-100 text-blue-700' : 'bg-green-100 text-green-700'
                      }`}>
                        {row.kind === 'forecast' ? 'Prévisionnel' : 'Planifié'}
                      </span>
                    </td>
                    <td className="py-3 px-4 text-sm text-right text-green-600 font-medium">
                      {row.income > 0 ? formatCurrency(row.income) : "-"}
                    </td>
                    <td className="py-3 px-4 text-sm text-right text-red-600 font-medium">
                      {row.expense > 0 ? formatCurrency(row.expense) : "-"}
                    </td>
                    <td className="py-3 px-4 text-sm text-right font-semibold">
                      {formatCurrency(row.calculatedBalance)}
                    </td>
                    <td className="py-3 px-4 text-right">
                      {!row.isGrouped && (
                        <div className="flex justify-end gap-2">
                          {!showCompleted && (
                            <Button
                              onClick={() => handleValidateTransaction(row)}
                              className="text-sm px-3 py-1 bg-blue-600 hover:bg-blue-700"
                            >
                              Valider
                            </Button>
                          )}
                          <Button
                            variant="secondary"
                            onClick={() => handleEdit(row)}
                            className="text-sm px-3 py-1"
                          >
                            Modifier
                          </Button>
                          <Button
                            variant="danger"
                            onClick={() => handleDeleteTransaction(row.id)}
                            className="text-sm px-3 py-1"
                          >
                            Supprimer
                          </Button>
                        </div>
                      )}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        {allTransactionsWithBalance.length > 0 && (
          <div className="mt-4 pt-4 border-t border-gray-200">
            <div className="flex justify-between items-center text-sm">
              <span className="text-gray-600">
                Total: {allTransactionsWithBalance.length} ligne
                {allTransactionsWithBalance.length > 1 ? "s" : ""}
              </span>
              <div className="flex gap-6">
                <span className="text-green-600 font-medium">
                  Recettes:{" "}
                  {formatCurrency(
                    allTransactionsWithBalance.reduce(
                      (sum: number, t: any) => sum + (t.income || 0),
                      0,
                    ),
                  )}
                </span>
                <span className="text-red-600 font-medium">
                  Dépenses:{" "}
                  {formatCurrency(
                    allTransactionsWithBalance.reduce(
                      (sum: number, t: any) => sum + (t.expense || 0),
                      0,
                    ),
                  )}
                </span>
              </div>
            </div>
          </div>
        )}
      </Card>
    </div>
  );
};

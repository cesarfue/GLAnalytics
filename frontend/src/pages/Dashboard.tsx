import React from 'react';
import { Card } from '../components/Card';
import { useAuth } from '../contexts/AuthContext';

export const Dashboard: React.FC = () => {
  const { user } = useAuth();

  return (
    <div>
      <h1 className="text-3xl font-bold text-gray-800 mb-6">Tableau de bord</h1>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 mb-6">
        <Card className="bg-gradient-to-br from-primary-500 to-primary-600 text-white">
          <h3 className="text-lg font-semibold mb-2">Bienvenue !</h3>
          <p className="text-primary-100">
            {user?.firstName} {user?.lastName}
          </p>
        </Card>

        <Card>
          <h3 className="text-lg font-semibold text-gray-800 mb-2">Transactions à venir</h3>
          <p className="text-3xl font-bold text-primary-600">0</p>
          <p className="text-sm text-gray-600 mt-1">En attente ce mois-ci</p>
        </Card>

        <Card>
          <h3 className="text-lg font-semibold text-gray-800 mb-2">Solde actuel</h3>
          <p className="text-3xl font-bold text-gray-800">€0.00</p>
          <p className="text-sm text-gray-600 mt-1">À ce jour</p>
        </Card>
      </div>

      <Card title="Démarrage">
        <div className="space-y-4">
          <p className="text-gray-600">
            Bienvenue sur GLAnalytics ! Cette application vous aide à gérer vos analyses comptables et prévisions.
          </p>
          <div className="space-y-2">
            <h4 className="font-semibold text-gray-800">Liens rapides :</h4>
            <ul className="list-disc list-inside text-gray-600 space-y-1">
              <li>Consulter et gérer les transactions</li>
              <li>Planifier les budgets par projet</li>
              <li>Suivre les projections de trésorerie</li>
              {user?.role === 'admin' && <li>Gérer les utilisateurs et paramètres</li>}
            </ul>
          </div>
        </div>
      </Card>
    </div>
  );
};

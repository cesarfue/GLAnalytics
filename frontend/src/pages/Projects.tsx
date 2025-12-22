import React, { useState, useEffect } from 'react';
import { Card } from '../components/Card';
import { Button } from '../components/Button';
import { Input } from '../components/Input';
import { Project } from '../types';
import { projectsService } from '../services/projects.service';
import { useAuth } from '../contexts/AuthContext';

export const Projects: React.FC = () => {
  const { user } = useAuth();
  const [projects, setProjects] = useState<Project[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState('');
  const [showCreateForm, setShowCreateForm] = useState(false);
  const [editingProject, setEditingProject] = useState<Project | null>(null);
  const [formData, setFormData] = useState({
    name: '',
    year: new Date().getFullYear(),
    paheko_id: '',
    status: 'active' as 'active' | 'archived',
    forecastStartDate: '',
  });

  useEffect(() => {
    loadProjects();
  }, []);

  const loadProjects = async () => {
    try {
      const data = await projectsService.getAll();
      setProjects(data);
    } catch (err: any) {
      setError(err.response?.data?.message || 'Échec du chargement des projets');
    } finally {
      setIsLoading(false);
    }
  };

  const handleCreateOrUpdate = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    try {
      const data = {
        name: formData.name,
        year: formData.year,
        paheko_id: formData.paheko_id ? parseInt(formData.paheko_id) : undefined,
        status: formData.status,
        forecastStartDate: formData.forecastStartDate || undefined,
      };

      if (editingProject) {
        await projectsService.update(editingProject.id, data);
      } else {
        await projectsService.create(data);
      }

      setShowCreateForm(false);
      setEditingProject(null);
      setFormData({
        name: '',
        year: new Date().getFullYear(),
        paheko_id: '',
        status: 'active',
        forecastStartDate: '',
      });
      loadProjects();
    } catch (err: any) {
      setError(err.response?.data?.message || `Échec ${editingProject ? 'de la modification' : 'de la création'} du projet`);
    }
  };

  const handleEdit = (project: Project) => {
    setEditingProject(project);
    setFormData({
      name: project.name,
      year: project.year,
      paheko_id: project.paheko_id?.toString() || '',
      status: project.status,
      forecastStartDate: project.forecastStartDate || '',
    });
    setShowCreateForm(true);
  };

  const handleCancelEdit = () => {
    setEditingProject(null);
    setShowCreateForm(false);
    setFormData({
      name: '',
      year: new Date().getFullYear(),
      paheko_id: '',
      status: 'active',
      forecastStartDate: '',
    });
  };

  const handleDelete = async (id: number) => {
    if (!window.confirm('Êtes-vous sûr de vouloir supprimer ce projet ?')) return;

    try {
      await projectsService.delete(id);
      loadProjects();
    } catch (err: any) {
      setError(err.response?.data?.message || 'Échec de la suppression du projet');
    }
  };

  if (isLoading) {
    return (
      <div className="flex items-center justify-center py-12">
        <div className="text-gray-600">Chargement des projets...</div>
      </div>
    );
  }

  const isAdmin = user?.role === 'admin';

  return (
    <div>
      <div className="flex justify-between items-center mb-6">
        <h1 className="text-3xl font-bold text-gray-800">Projets</h1>
        {isAdmin && (
          <Button onClick={() => setShowCreateForm(!showCreateForm)}>
            {showCreateForm ? 'Annuler' : 'Nouveau projet'}
          </Button>
        )}
      </div>

      {error && (
        <div className="bg-red-50 text-red-600 px-4 py-3 rounded-lg mb-6">
          {error}
        </div>
      )}

      {showCreateForm && isAdmin && (
        <Card className="mb-6" title={editingProject ? 'Modifier le projet' : 'Créer un nouveau projet'}>
          <form onSubmit={handleCreateOrUpdate} className="space-y-4">
            <div className="grid grid-cols-3 gap-4">
              <Input
                label="Nom du projet"
                value={formData.name}
                onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                required
                placeholder="ex: 2025 Fulgurances"
              />
              <Input
                type="number"
                label="Année"
                value={formData.year}
                onChange={(e) => setFormData({ ...formData, year: parseInt(e.target.value) })}
                required
              />
              <Input
                type="date"
                label="Date du projet"
                value={formData.forecastStartDate}
                onChange={(e) => setFormData({ ...formData, forecastStartDate: e.target.value })}
                placeholder="Date de début"
              />
            </div>

            <Input
              type="number"
              label="ID Paheko (optionnel)"
              value={formData.paheko_id}
              onChange={(e) => setFormData({ ...formData, paheko_id: e.target.value })}
              placeholder="ID du projet dans Paheko"
            />

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Statut</label>
              <select
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary-500"
                value={formData.status}
                onChange={(e) => setFormData({ ...formData, status: e.target.value as 'active' | 'archived' })}
              >
                <option value="active">Actif</option>
                <option value="archived">Archivé</option>
              </select>
            </div>

            <div className="flex gap-2">
              <Button type="submit">
                {editingProject ? 'Modifier le projet' : 'Créer le projet'}
              </Button>
              {editingProject && (
                <Button type="button" variant="secondary" onClick={handleCancelEdit}>
                  Annuler
                </Button>
              )}
            </div>
          </form>
        </Card>
      )}

      <Card>
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead>
              <tr className="border-b border-gray-200">
                <th className="text-left py-3 px-4 font-semibold text-gray-700">Nom</th>
                <th className="text-left py-3 px-4 font-semibold text-gray-700">Année</th>
                <th className="text-left py-3 px-4 font-semibold text-gray-700">Date</th>
                <th className="text-left py-3 px-4 font-semibold text-gray-700">ID Paheko</th>
                <th className="text-left py-3 px-4 font-semibold text-gray-700">Statut</th>
                {isAdmin && (
                  <th className="text-right py-3 px-4 font-semibold text-gray-700">Actions</th>
                )}
              </tr>
            </thead>
            <tbody>
              {projects.length === 0 ? (
                <tr>
                  <td colSpan={isAdmin ? 6 : 5} className="text-center py-8 text-gray-500">
                    {isAdmin
                      ? 'Aucun projet. Créez-en un pour commencer.'
                      : 'Aucun projet disponible.'}
                  </td>
                </tr>
              ) : (
                projects.map((project) => (
                  <tr key={project.id} className="border-b border-gray-100 hover:bg-gray-50">
                    <td className="py-3 px-4 font-medium">{project.name}</td>
                    <td className="py-3 px-4">{project.year}</td>
                    <td className="py-3 px-4">
                      {project.forecastStartDate ? new Date(project.forecastStartDate).toLocaleDateString('fr-FR') : <span className="text-gray-400">-</span>}
                    </td>
                    <td className="py-3 px-4">
                      {project.paheko_id || <span className="text-gray-400">-</span>}
                    </td>
                    <td className="py-3 px-4">
                      <span className={`px-2 py-1 rounded text-xs font-medium ${
                        project.status === 'active'
                          ? 'bg-green-100 text-green-700'
                          : 'bg-gray-100 text-gray-700'
                      }`}>
                        {project.status === 'active' ? 'Actif' : 'Archivé'}
                      </span>
                    </td>
                    {isAdmin && (
                      <td className="py-3 px-4 text-right">
                        <div className="flex justify-end gap-2">
                          <Button
                            variant="secondary"
                            onClick={() => handleEdit(project)}
                            className="text-sm px-3 py-1"
                          >
                            Modifier
                          </Button>
                          <Button
                            variant="danger"
                            onClick={() => handleDelete(project.id)}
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

        {projects.length > 0 && (
          <div className="mt-4 pt-4 border-t border-gray-200">
            <span className="text-sm text-gray-600">
              Total: {projects.length} projet{projects.length > 1 ? 's' : ''}
              {' - '}
              {projects.filter(p => p.status === 'active').length} actif{projects.filter(p => p.status === 'active').length > 1 ? 's' : ''}
            </span>
          </div>
        )}
      </Card>
    </div>
  );
};

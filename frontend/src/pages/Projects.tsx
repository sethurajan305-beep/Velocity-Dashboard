import React, { useEffect, useState, useContext } from 'react';
import { api } from '../lib/api';
import { AuthContext } from '../context/AuthContext';

interface Project {
    id: string;
    name: string;
    description: string;
    client: { name: string };
    _count?: { tasks: number };
}

interface Client {
    id: string;
    name: string;
}

export default function Projects() {
    const [projects, setProjects] = useState<Project[]>([]);
    const [clients, setClients] = useState<Client[]>([]);
    const [isLoading, setIsLoading] = useState(true);
    const { user } = useContext(AuthContext);

    const [showModal, setShowModal] = useState(false);
    const [newProjName, setNewProjName] = useState('');
    const [newProjDesc, setNewProjDesc] = useState('');
    const [selectedClient, setSelectedClient] = useState('');
    const [isCreating, setIsCreating] = useState(false);
    const [error, setError] = useState('');

    const fetchProjects = async () => {
        try {
            const res = await api.get('/projects');
            setProjects(res.data.data);
        } catch (error) {}
    };

    const fetchClients = async () => {
        try {
            const res = await api.get('/clients');
            setClients(res.data.data);
            if (res.data.data.length > 0) {
                setSelectedClient(res.data.data[0].id);
            }
        } catch (error) {}
    };

    useEffect(() => {
        setIsLoading(true);
        Promise.all([fetchProjects(), fetchClients()]).finally(() => setIsLoading(false));
    }, []);

    const handleCreateProject = async (e: React.FormEvent) => {
        e.preventDefault();
        setError('');
        setIsCreating(true);
        try {
            await api.post('/projects', {
                name: newProjName,
                description: newProjDesc,
                clientId: selectedClient
            });
            setShowModal(false);
            setNewProjName('');
            setNewProjDesc('');
            setSelectedClient(clients[0]?.id || '');
            await fetchProjects();
        } catch (err: any) {
            setError(err.response?.data?.error || 'Failed to create project. Ensure you have permissions and valid data.');
        } finally {
            setIsCreating(false);
        }
    };

    if (isLoading) return <div className="p-8 text-center text-gray-500 animate-pulse">Loading projects...</div>;

    return (
        <div className="space-y-6">
            <div className="flex justify-between items-center bg-white p-4 rounded-lg shadow-sm">
                <h1 className="text-2xl font-bold text-gray-900">Projects Workspace</h1>
                {(user?.role === 'ADMIN' || user?.role === 'PROJECT_MANAGER') && (
                    <button 
                        onClick={() => setShowModal(true)}
                        className="bg-blue-600 text-white px-5 py-2.5 rounded-md hover:bg-blue-700 transition font-medium shadow"
                    >
                        + New Project
                    </button>
                )}
            </div>

            {showModal && (
                <div className="fixed inset-0 bg-gray-900 bg-opacity-50 overflow-y-auto h-full w-full flex items-center justify-center z-50 transition-opacity">
                    <div className="bg-white p-8 rounded-lg shadow-2xl max-w-lg w-full">
                        <h2 className="text-2xl font-bold mb-6 text-gray-800 border-b pb-2">Create New Project</h2>
                        {error && <div className="text-red-600 text-sm mb-4 bg-red-50 p-3 rounded-md border border-red-200">{error}</div>}
                        <form onSubmit={handleCreateProject}>
                            <div className="mb-5">
                                <label className="block text-sm font-semibold text-gray-700 mb-1">Project Name</label>
                                <input type="text" required value={newProjName} onChange={e => setNewProjName(e.target.value)} className="w-full p-3 border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500 outline-none transition" placeholder="e.g. Website Redesign" />
                            </div>
                            <div className="mb-5">
                                <label className="block text-sm font-semibold text-gray-700 mb-1">Description (Optional)</label>
                                <textarea value={newProjDesc} onChange={e => setNewProjDesc(e.target.value)} className="w-full p-3 border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500 outline-none transition resize-none" rows={3} placeholder="Brief project goals..."></textarea>
                            </div>
                            <div className="mb-6">
                                <label className="block text-sm font-semibold text-gray-700 mb-1">Assign Client</label>
                                {clients.length === 0 ? (
                                    <p className="text-sm italic mt-1 text-red-500 bg-red-50 p-2 rounded">No clients available. Please have an Admin create a client first.</p>
                                ) : (
                                    <select required value={selectedClient} onChange={e => setSelectedClient(e.target.value)} className="w-full p-3 border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500 outline-none bg-white">
                                        <option value="" disabled>Select a client...</option>
                                        {clients.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
                                    </select>
                                )}
                            </div>
                            <div className="flex justify-end space-x-3 pt-4 border-t">
                                <button type="button" onClick={() => setShowModal(false)} className="px-5 py-2.5 bg-gray-100 text-gray-800 rounded-md hover:bg-gray-200 transition font-medium">Cancel</button>
                                <button type="submit" disabled={isCreating || clients.length === 0} className="px-5 py-2.5 bg-blue-600 text-white rounded-md hover:bg-blue-700 transition font-medium disabled:opacity-50">{isCreating ? 'Creating...' : 'Launch Project'}</button>
                            </div>
                        </form>
                    </div>
                </div>
            )}

            <div className="bg-white shadow overflow-hidden sm:rounded-lg border border-gray-200">
                <ul className="divide-y divide-gray-200">
                    {projects.map((project) => (
                        <li key={project.id}>
                            <div className="px-6 py-5 hover:bg-gray-50 flex items-center justify-between transition group">
                                <div className="flex flex-col gap-1">
                                    <p className="text-lg font-bold text-gray-900 group-hover:text-blue-600 transition">{project.name}</p>
                                    <div className="flex items-center gap-3">
                                        <span className="inline-flex items-center text-xs font-semibold text-blue-700 bg-blue-50 px-2.5 py-0.5 rounded border border-blue-200">
                                            Client: {project.client?.name}
                                        </span>
                                    </div>
                                </div>
                                <div className="text-sm text-gray-600 truncate max-w-md italic">
                                    {project.description || 'No description provided.'}
                                </div>
                            </div>
                        </li>
                    ))}
                    {projects.length === 0 && (
                        <div className="p-12 text-center flex flex-col items-center">
                            <div className="w-16 h-16 bg-gray-100 rounded-full flex items-center justify-center mb-4">
                                <span className="text-gray-400 text-2xl">📋</span>
                            </div>
                            <h3 className="text-lg font-medium text-gray-900">No projects yet</h3>
                            <p className="mt-1 text-sm text-gray-500">Get started by creating a new project above.</p>
                        </div>
                    )}
                </ul>
            </div>
        </div>
    );
}

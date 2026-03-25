import React, { useEffect, useState, useContext } from 'react';
import { useSearchParams } from 'react-router-dom';
import { api } from '../lib/api';
import { SocketContext } from '../context/SocketContext';
import { AuthContext } from '../context/AuthContext';
import { Filter, Plus } from 'lucide-react';

interface Task {
    id: string;
    title: string;
    description: string;
    status: 'TODO' | 'IN_PROGRESS' | 'IN_REVIEW' | 'DONE' | 'OVERDUE';
    priority: 'LOW' | 'MEDIUM' | 'HIGH' | 'CRITICAL';
    dueDate: string;
    project: { name: string };
    assignedToId: string;
}

interface UserRes { id: string; name: string; role: string; }
interface ProjRes { id: string; name: string; }

export default function Tasks() {
    const [tasks, setTasks] = useState<Task[]>([]);
    const [isLoading, setIsLoading] = useState(true);
    const [searchParams, setSearchParams] = useSearchParams();
    const { socket } = useContext(SocketContext);
    const { user } = useContext(AuthContext);

    const [showModal, setShowModal] = useState(false);
    const [isCreating, setIsCreating] = useState(false);
    const [error, setError] = useState('');
    
    // Form fields
    const [title, setTitle] = useState('');
    const [description, setDescription] = useState('');
    const [projectId, setProjectId] = useState('');
    const [assignedToId, setAssignedToId] = useState('');
    const [priority, setPriority] = useState('MEDIUM');
    const [dueDate, setDueDate] = useState('');

    const [availableUsers, setAvailableUsers] = useState<UserRes[]>([]);
    const [availableProjects, setAvailableProjects] = useState<ProjRes[]>([]);

    const statusFilter = searchParams.get('status') || '';
    const priorityFilter = searchParams.get('priority') || '';

    const fetchTasks = async () => {
        try {
            const params: any = {};
            if (statusFilter) params.status = statusFilter;
            if (priorityFilter) params.priority = priorityFilter;
            const res = await api.get('/tasks', { params });
            setTasks(res.data.data);
        } catch (error) {}
        finally { setIsLoading(false); }
    };

    const fetchDependencies = async () => {
        try {
            // Only fetch if admin or PM and considering creating a task
            if (user?.role === 'ADMIN' || user?.role === 'PROJECT_MANAGER') {
                const [pRes, uRes] = await Promise.all([
                    api.get('/projects'),
                    api.get('/users')
                ]);
                setAvailableProjects(pRes.data.data);
                // Allow assignment to any registered user
                setAvailableUsers(uRes.data.data);
            }
        } catch (error) {}
    };

    useEffect(() => {
        setIsLoading(true);
        fetchTasks();
    }, [statusFilter, priorityFilter]);

    useEffect(() => {
        fetchDependencies();
    }, []);

    useEffect(() => {
        if (!socket) return;
        socket.on('task_updated', (updatedTask: Task) => {
            setTasks(prev => prev.map(t => t.id === updatedTask.id ? { ...t, status: updatedTask.status } : t));
        });
        socket.on('tasks_overdue', (data: { updatedTaskIds: string[] }) => {
             setTasks(prev => prev.map(t => data.updatedTaskIds.includes(t.id) ? { ...t, status: 'OVERDUE' } : t));
        });
        socket.on('new_notification', () => fetchTasks()); // Simple refresh logic
        return () => {
            socket.off('task_updated');
            socket.off('tasks_overdue');
            socket.off('new_notification');
        }
    }, [socket]);

    const updateStatus = async (id: string, newStatus: string) => {
        try {
            setTasks(prev => prev.map(t => t.id === id ? { ...t, status: newStatus as any } : t));
            await api.patch(`/tasks/${id}/status`, { status: newStatus });
        } catch (e) {}
    };

    const handleCreateTask = async (e: React.FormEvent) => {
        e.preventDefault();
        setError('');
        setIsCreating(true);
        try {
            const ISOdate = new Date(dueDate).toISOString();
            await api.post('/tasks', {
                title,
                description,
                projectId,
                assignedToId,
                status: 'TODO',
                priority,
                dueDate: ISOdate
            });
            setShowModal(false);
            setTitle('');
            setDescription('');
            setProjectId('');
            setAssignedToId('');
            setDueDate('');
            await fetchTasks();
        } catch (err: any) {
            setError(err.response?.data?.error || 'Failed to assign task. Project ownership check failed.');
        } finally {
            setIsCreating(false);
        }
    };

    const statusColors: Record<string, string> = {
        'TODO': 'bg-gray-100 text-gray-800 border-gray-200',
        'IN_PROGRESS': 'bg-blue-50 text-blue-700 border-blue-200',
        'IN_REVIEW': 'bg-yellow-50 text-yellow-700 border-yellow-200',
        'DONE': 'bg-green-50 text-green-700 border-green-200',
        'OVERDUE': 'bg-red-50 text-red-700 border-red-200'
    };

    const priorityColors: Record<string, string> = {
        'LOW': 'bg-gray-100 text-gray-700',
        'MEDIUM': 'bg-blue-100 text-blue-800',
        'HIGH': 'bg-orange-100 text-orange-800',
        'CRITICAL': 'bg-red-100 text-red-800 font-bold'
    };

    if (isLoading) return <div className="animate-pulse p-8 text-center text-gray-500">Loading tasks...</div>;

    return (
        <div className="space-y-6">
            <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 bg-white p-4 rounded-lg shadow-sm">
                <h1 className="text-2xl font-bold text-gray-900">Task Board</h1>
                
                <div className="flex items-center gap-3 w-full sm:w-auto overflow-x-auto">
                    <div className="flex space-x-2 bg-gray-50 p-2 rounded-md border border-gray-200 min-w-max">
                        <Filter className="w-4 h-4 text-gray-500 mt-2" />
                        <select 
                            value={statusFilter} 
                            onChange={(e) => {
                                const newParams = new URLSearchParams(searchParams);
                                if (e.target.value) newParams.set('status', e.target.value);
                                else newParams.delete('status');
                                setSearchParams(newParams);
                            }}
                            className="bg-white border border-gray-300 text-gray-700 text-sm rounded focus:ring-blue-500 focus:border-blue-500 p-1.5"
                        >
                            <option value="">All Statuses</option>
                            <option value="TODO">To Do</option>
                            <option value="IN_PROGRESS">In Progress</option>
                            <option value="IN_REVIEW">In Review</option>
                            <option value="DONE">Done</option>
                            <option value="OVERDUE">Overdue</option>
                        </select>

                        <select 
                            value={priorityFilter} 
                            onChange={(e) => {
                                const newParams = new URLSearchParams(searchParams);
                                if (e.target.value) newParams.set('priority', e.target.value);
                                else newParams.delete('priority');
                                setSearchParams(newParams);
                            }}
                            className="bg-white border border-gray-300 text-gray-700 text-sm rounded focus:ring-blue-500 focus:border-blue-500 p-1.5"
                        >
                            <option value="">All Priorities</option>
                            <option value="LOW">Low</option>
                            <option value="MEDIUM">Medium</option>
                            <option value="HIGH">High</option>
                            <option value="CRITICAL">Critical</option>
                        </select>
                    </div>

                    {(user?.role === 'ADMIN' || user?.role === 'PROJECT_MANAGER') && (
                        <button 
                            onClick={() => setShowModal(true)}
                            className="bg-blue-600 text-white px-4 py-2.5 rounded-md hover:bg-blue-700 transition flex items-center font-medium shadow min-w-max"
                        >
                            <Plus className="w-5 h-5 mr-1" /> Assign Task
                        </button>
                    )}
                </div>
            </div>

            {showModal && (
                <div className="fixed inset-0 bg-gray-900 bg-opacity-50 h-full w-full flex items-center justify-center z-50 p-4">
                    <div className="bg-white p-6 sm:p-8 rounded-xl shadow-2xl max-w-lg w-full max-h-[90vh] overflow-y-auto">
                        <h2 className="text-xl font-bold mb-5 text-gray-900 border-b pb-3">Assign New Task</h2>
                        {error && <div className="text-red-600 text-sm mb-4 bg-red-50 p-3 rounded-md border border-red-200">{error}</div>}
                        <form onSubmit={handleCreateTask} className="space-y-4">
                            <div>
                                <label className="block text-sm text-gray-700 font-semibold mb-1">Task Title</label>
                                <input type="text" required value={title} onChange={e => setTitle(e.target.value)} className="w-full p-2.5 border border-gray-300 rounded focus:ring-2 focus:ring-blue-500" placeholder="e.g. Design DB Schema" />
                            </div>
                            <div>
                                <label className="block text-sm text-gray-700 font-semibold mb-1">Description</label>
                                <textarea value={description} onChange={e => setDescription(e.target.value)} className="w-full p-2.5 border border-gray-300 rounded focus:ring-2 focus:ring-blue-500" rows={2}></textarea>
                            </div>
                            
                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                                <div>
                                    <label className="block text-sm text-gray-700 font-semibold mb-1">Project</label>
                                    <select required value={projectId} onChange={e => setProjectId(e.target.value)} className="w-full p-2.5 border border-gray-300 rounded bg-white">
                                        <option value="" disabled>Select...</option>
                                        {availableProjects.map(p => <option key={p.id} value={p.id}>{p.name}</option>)}
                                    </select>
                                </div>
                                <div>
                                    <label className="block text-sm text-gray-700 font-semibold mb-1">Assign To</label>
                                    <select required value={assignedToId} onChange={e => setAssignedToId(e.target.value)} className="w-full p-2.5 border border-gray-300 rounded bg-white">
                                        <option value="" disabled>Select...</option>
                                        {availableUsers.map(u => <option key={u.id} value={u.id}>{u.name}</option>)}
                                    </select>
                                </div>
                            </div>

                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                                <div>
                                    <label className="block text-sm text-gray-700 font-semibold mb-1">Priority</label>
                                    <select value={priority} onChange={e => setPriority(e.target.value)} className="w-full p-2.5 border border-gray-300 rounded bg-white">
                                        <option value="LOW">Low</option>
                                        <option value="MEDIUM">Medium</option>
                                        <option value="HIGH">High</option>
                                        <option value="CRITICAL">Critical</option>
                                    </select>
                                </div>
                                <div>
                                    <label className="block text-sm text-gray-700 font-semibold mb-1">Due Date</label>
                                    <input type="date" required value={dueDate} onChange={e => setDueDate(e.target.value)} className="w-full p-2.5 border border-gray-300 rounded" />
                                </div>
                            </div>
                            
                            <div className="flex justify-end space-x-3 pt-5 mt-2 border-t text-sm font-medium">
                                <button type="button" onClick={() => setShowModal(false)} className="px-5 py-2.5 bg-gray-100 text-gray-700 rounded hover:bg-gray-200 transition">Cancel</button>
                                <button type="submit" disabled={isCreating} className="px-5 py-2.5 bg-blue-600 text-white rounded hover:bg-blue-700 transition">{isCreating ? 'Assigning...' : 'Assign Task'}</button>
                            </div>
                        </form>
                    </div>
                </div>
            )}

            <div className="bg-white shadow-xl overflow-hidden sm:rounded-xl border border-gray-100">
                <ul className="divide-y divide-gray-100">
                    {tasks.map((task) => {
                        const canEdit = user?.role === 'ADMIN' || (user?.role === 'DEVELOPER' && task.assignedToId === user?.id) || user?.role === 'PROJECT_MANAGER';
                        return (
                            <li key={task.id} className="p-5 sm:px-6 hover:bg-blue-50 transition-colors group">
                                <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
                                    <div className="flex flex-col">
                                        <p className="text-base font-bold text-gray-900 group-hover:text-blue-700 transition">{task.title}</p>
                                        <p className="text-sm font-medium text-gray-500 mt-1 flex items-center">
                                            <span className="bg-gray-200 w-2 h-2 rounded-full mr-2"></span>
                                            {task.project?.name}
                                        </p>
                                    </div>
                                    <div className="flex flex-col sm:flex-row items-start sm:items-center gap-3 sm:gap-4 w-full sm:w-auto">
                                        <div className="flex space-x-3">
                                            <span className={`px-2.5 py-1 inline-flex text-xs font-bold rounded-md ${priorityColors[task.priority]}`}>
                                                {task.priority}
                                            </span>
                                            {canEdit ? (
                                                <select 
                                                    value={task.status} 
                                                    onChange={(e) => updateStatus(task.id, e.target.value)}
                                                    className={`text-xs font-bold rounded-md border focus:ring-2 focus:ring-blue-500 cursor-pointer shadow-sm ${statusColors[task.status]}`}
                                                >
                                                    <option value="TODO">TODO</option>
                                                    <option value="IN_PROGRESS">IN PROGRESS</option>
                                                    <option value="IN_REVIEW">IN REVIEW</option>
                                                    <option value="DONE">DONE</option>
                                                    {task.status === 'OVERDUE' && <option value="OVERDUE">OVERDUE</option>}
                                                </select>
                                            ) : (
                                                <span className={`px-2.5 py-1 inline-flex text-xs font-bold rounded-md border ${statusColors[task.status]}`}>
                                                    {task.status}
                                                </span>
                                            )}
                                        </div>
                                        <p className="text-xs font-medium text-gray-500 flex items-center bg-gray-50 px-2 py-1 rounded border">
                                            Due: {new Date(task.dueDate).toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' })}
                                        </p>
                                    </div>
                                </div>
                            </li>
                        )
                    })}
                    {tasks.length === 0 && (
                        <div className="p-12 text-center text-gray-500">
                            No tasks found matching current filters.
                        </div>
                    )}
                </ul>
            </div>
        </div>
    );
}

import React, { useEffect, useState } from 'react';
import { api } from '../lib/api';
import ActivityFeed from '../components/ActivityFeed';
import { Users, Briefcase, CheckCircle, AlertTriangle } from 'lucide-react';

interface AdminStats {
    totalProjects: number;
    tasksByStatus: { status: string; _count: number }[];
    overdueCount: number;
    activeUsersOnline: number;
}

export default function AdminDashboard() {
    const [stats, setStats] = useState<AdminStats | null>(null);

    useEffect(() => {
        const fetchStats = async () => {
            const res = await api.get('/users/dashboard');
            setStats(res.data.data);
        };
        fetchStats();
        
        // Refresh online count every 30s
        const interval = setInterval(fetchStats, 30000);
        return () => clearInterval(interval);
    }, []);

    if (!stats) return <div className="animate-pulse">Loading Admin Dashboard...</div>;

    const totalTasks = stats.tasksByStatus?.reduce((acc, curr) => acc + curr._count, 0) || 0;

    return (
        <div className="space-y-6">
            <h1 className="text-2xl font-bold text-gray-900">Admin Overview</h1>
            
            <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
                <div className="bg-white overflow-hidden shadow rounded-lg px-4 py-5 sm:p-6">
                    <div className="flex items-center">
                        <div className="flex-shrink-0 bg-blue-500 rounded-md p-3">
                            <Briefcase className="h-6 w-6 text-white" />
                        </div>
                        <div className="ml-5 w-0 flex-1">
                            <dt className="text-sm font-medium text-gray-500 truncate">Total Projects</dt>
                            <dd className="text-2xl font-semibold text-gray-900">{stats.totalProjects}</dd>
                        </div>
                    </div>
                </div>

                <div className="bg-white overflow-hidden shadow rounded-lg px-4 py-5 sm:p-6">
                    <div className="flex items-center">
                        <div className="flex-shrink-0 bg-green-500 rounded-md p-3">
                            <CheckCircle className="h-6 w-6 text-white" />
                        </div>
                        <div className="ml-5 w-0 flex-1">
                            <dt className="text-sm font-medium text-gray-500 truncate">Total Tasks</dt>
                            <dd className="text-2xl font-semibold text-gray-900">{totalTasks}</dd>
                        </div>
                    </div>
                </div>

                <div className="bg-white overflow-hidden shadow rounded-lg px-4 py-5 sm:p-6">
                    <div className="flex items-center">
                        <div className="flex-shrink-0 bg-red-500 rounded-md p-3">
                            <AlertTriangle className="h-6 w-6 text-white" />
                        </div>
                        <div className="ml-5 w-0 flex-1">
                            <dt className="text-sm font-medium text-gray-500 truncate">Overdue Tasks</dt>
                            <dd className="text-2xl font-semibold text-red-600">{stats.overdueCount}</dd>
                        </div>
                    </div>
                </div>

                <div className="bg-white overflow-hidden shadow rounded-lg px-4 py-5 sm:p-6">
                    <div className="flex items-center">
                        <div className="flex-shrink-0 bg-indigo-500 rounded-md p-3">
                            <Users className="h-6 w-6 text-white" />
                        </div>
                        <div className="ml-5 w-0 flex-1">
                            <dt className="text-sm font-medium text-gray-500 truncate">Active Users Online</dt>
                            <dd className="text-2xl font-semibold text-indigo-600">
                                <span className="relative inline-flex rounded-full h-3 w-3 bg-green-500 mr-2 border-2 border-white"></span>
                                {stats.activeUsersOnline}
                            </dd>
                        </div>
                    </div>
                </div>
            </div>

            <ActivityFeed />
        </div>
    );
}

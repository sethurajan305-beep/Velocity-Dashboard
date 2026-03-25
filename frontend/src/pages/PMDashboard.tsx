import React, { useEffect, useState } from 'react';
import { api } from '../lib/api';
import ActivityFeed from '../components/ActivityFeed';
import { Briefcase, Calendar, Star } from 'lucide-react';

interface PMStats {
    totalProjects: number;
    tasksByPriority: { priority: string; _count: number }[];
    upcomingDeadlines: number;
}

export default function PMDashboard() {
    const [stats, setStats] = useState<PMStats | null>(null);

    useEffect(() => {
        const fetchStats = async () => {
            const res = await api.get('/users/dashboard');
            setStats(res.data.data);
        };
        fetchStats();
    }, []);

    if (!stats) return <div className="animate-pulse">Loading PM Dashboard...</div>;

    const criticalTasks = stats.tasksByPriority?.find(t => t.priority === 'CRITICAL')?._count || 0;

    return (
        <div className="space-y-6">
            <h1 className="text-2xl font-bold text-gray-900">Project Manager Overview</h1>
            
            <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
                <div className="bg-white overflow-hidden shadow rounded-lg px-4 py-5 sm:p-6">
                    <div className="flex items-center">
                        <div className="flex-shrink-0 bg-blue-500 rounded-md p-3">
                            <Briefcase className="h-6 w-6 text-white" />
                        </div>
                        <div className="ml-5 w-0 flex-1">
                            <dt className="text-sm font-medium text-gray-500 truncate">My Projects</dt>
                            <dd className="text-2xl font-semibold text-gray-900">{stats.totalProjects}</dd>
                        </div>
                    </div>
                </div>

                <div className="bg-white overflow-hidden shadow rounded-lg px-4 py-5 sm:p-6">
                    <div className="flex items-center">
                        <div className="flex-shrink-0 bg-red-500 rounded-md p-3">
                            <Star className="h-6 w-6 text-white" />
                        </div>
                        <div className="ml-5 w-0 flex-1">
                            <dt className="text-sm font-medium text-gray-500 truncate">Critical Tasks</dt>
                            <dd className="text-2xl font-semibold text-red-600">{criticalTasks}</dd>
                        </div>
                    </div>
                </div>

                <div className="bg-white overflow-hidden shadow rounded-lg px-4 py-5 sm:p-6">
                    <div className="flex items-center">
                        <div className="flex-shrink-0 bg-orange-500 rounded-md p-3">
                            <Calendar className="h-6 w-6 text-white" />
                        </div>
                        <div className="ml-5 w-0 flex-1">
                            <dt className="text-sm font-medium text-gray-500 truncate">Upcoming Deadlines (7d)</dt>
                            <dd className="text-2xl font-semibold text-orange-600">{stats.upcomingDeadlines}</dd>
                        </div>
                    </div>
                </div>
            </div>

            <ActivityFeed />
        </div>
    );
}

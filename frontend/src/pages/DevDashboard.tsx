import React, { useEffect, useState } from 'react';
import { api } from '../lib/api';
import ActivityFeed from '../components/ActivityFeed';
import { Target, CheckCircle, Clock } from 'lucide-react';

interface DevStats {
    assignedTasks: number;
    completedTasks: number;
    upcomingDeadlines: number;
}

export default function DevDashboard() {
    const [stats, setStats] = useState<DevStats | null>(null);

    useEffect(() => {
        const fetchStats = async () => {
            const res = await api.get('/users/dashboard');
            setStats(res.data.data);
        };
        fetchStats();
    }, []);

    if (!stats) return <div className="animate-pulse">Loading Developer Dashboard...</div>;

    return (
        <div className="space-y-6">
            <h1 className="text-2xl font-bold text-gray-900">Developer Overview</h1>
            
            <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
                <div className="bg-white overflow-hidden shadow rounded-lg px-4 py-5 sm:p-6">
                    <div className="flex items-center">
                        <div className="flex-shrink-0 bg-blue-500 rounded-md p-3">
                            <Target className="h-6 w-6 text-white" />
                        </div>
                        <div className="ml-5 w-0 flex-1">
                            <dt className="text-sm font-medium text-gray-500 truncate">Assigned Tasks</dt>
                            <dd className="text-2xl font-semibold text-gray-900">{stats.assignedTasks}</dd>
                        </div>
                    </div>
                </div>

                <div className="bg-white overflow-hidden shadow rounded-lg px-4 py-5 sm:p-6">
                    <div className="flex items-center">
                        <div className="flex-shrink-0 bg-green-500 rounded-md p-3">
                            <CheckCircle className="h-6 w-6 text-white" />
                        </div>
                        <div className="ml-5 w-0 flex-1">
                            <dt className="text-sm font-medium text-gray-500 truncate">Completed Tasks</dt>
                            <dd className="text-2xl font-semibold text-green-600">{stats.completedTasks}</dd>
                        </div>
                    </div>
                </div>

                <div className="bg-white overflow-hidden shadow rounded-lg px-4 py-5 sm:p-6">
                    <div className="flex items-center">
                        <div className="flex-shrink-0 bg-orange-500 rounded-md p-3">
                            <Clock className="h-6 w-6 text-white" />
                        </div>
                        <div className="ml-5 w-0 flex-1">
                            <dt className="text-sm font-medium text-gray-500 truncate">Upcoming Deadlines (7d)</dt>
                            <dd className="text-2xl font-semibold text-orange-600">{stats.upcomingDeadlines}</dd>
                        </div>
                    </div>
                </div>
            </div>

            {/* In a real app, we might just show Dev's recent assigned task's feed segment. Global feed filter handles it. */}
            <ActivityFeed />
        </div>
    );
}

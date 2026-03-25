import React, { useState, useEffect, useContext } from 'react';
import { SocketContext } from '../context/SocketContext';
import { api } from '../lib/api';

interface Activity {
    id: string;
    action: string;
    createdAt: string;
    user: { name: string };
    project: { name: string };
    task: { title: string };
}

export default function ActivityFeed({ projectId }: { projectId?: string }) {
    const [activities, setActivities] = useState<Activity[]>([]);
    const [isLoading, setIsLoading] = useState(true);
    const { socket } = useContext(SocketContext);

    useEffect(() => {
        const fetchFeed = async () => {
            try {
                const res = await api.get('/activity/feed', { params: { projectId } });
                setActivities(res.data.data);
            } catch (error) {
            } finally {
                setIsLoading(false);
            }
        };

        fetchFeed();
    }, [projectId]);

    useEffect(() => {
        if (!socket) return;
        
        // This handles real-time injection. The backend emits to specific project rooms or global.
        socket.on('new_activity', (activity: Activity) => {
            setActivities(prev => [activity, ...prev].slice(0, 50)); // keep last 50
        });

        return () => {
            socket.off('new_activity');
        }
    }, [socket]);

    if (isLoading) return <div className="p-4 text-gray-500 animate-pulse">Loading activity...</div>;

    return (
        <div className="bg-white rounded-lg shadow mt-6">
            <div className="px-4 py-5 sm:px-6 border-b">
                <h3 className="text-lg leading-6 font-medium text-gray-900">Live Activity Feed</h3>
            </div>
            <ul className="divide-y divide-gray-200 block max-h-96 overflow-y-auto">
                {activities.length === 0 && <p className="p-4 text-sm text-gray-500 text-center">No recent activity.</p>}
                
                {activities.map((act) => {
                    const timeAgo = Math.round((new Date().getTime() - new Date(act.createdAt).getTime()) / 60000);
                    const timeStr = timeAgo < 1 ? 'Just now' : `${timeAgo} mins ago`;

                    return (
                        <li key={act.id} className="p-4 hover:bg-gray-50 flex space-x-3">
                            <div className="flex-shrink-0">
                                <span className="inline-flex items-center justify-center h-8 w-8 rounded-full bg-blue-100">
                                    <span className="text-sm font-medium leading-none text-blue-700">
                                        {act.user?.name?.charAt(0) || 'U'}
                                    </span>
                                </span>
                            </div>
                            <div className="flex-1 space-y-1">
                                <div className="flex items-center justify-between">
                                    <h3 className="text-sm font-medium text-gray-900">{act.user?.name}</h3>
                                    <p className="text-xs text-gray-500">{timeStr}</p>
                                </div>
                                <p className="text-sm text-gray-600">
                                    {act.action}
                                </p>
                            </div>
                        </li>
                    );
                })}
            </ul>
        </div>
    );
}

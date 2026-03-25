import React, { useContext, useEffect, useState } from 'react';
import { SocketContext } from '../context/SocketContext';
import { api } from '../lib/api';
import { Bell } from 'lucide-react';

interface Notification {
    id: string;
    message: string;
    isRead: boolean;
    createdAt: string;
}

export default function NotificationsWrapper() {
    const { socket } = useContext(SocketContext);
    const [notifications, setNotifications] = useState<Notification[]>([]);
    const [isOpen, setIsOpen] = useState(false);

    useEffect(() => {
        const fetchNotifications = async () => {
            try {
                const res = await api.get('/activity/notifications');
                setNotifications(res.data.data);
            } catch (error) {}
        };
        fetchNotifications();
    }, []);

    useEffect(() => {
        if (!socket) return;
        socket.on('new_notification', (notif: { message: string }) => {
            const newNotif = {
                id: Math.random().toString(), // temporary until refetch
                message: notif.message,
                isRead: false,
                createdAt: new Date().toISOString()
            };
            setNotifications(prev => [newNotif, ...prev]);
        });
        return () => {
            socket.off('new_notification');
        }
    }, [socket]);

    const unreadCount = notifications.filter(n => !n.isRead).length;

    const markAsRead = async (id: string) => {
        try {
            await api.patch(`/activity/notifications/${id}/read`);
            setNotifications(prev => prev.map(n => n.id === id ? { ...n, isRead: true } : n));
        } catch (e) {}
    };

    return (
        <div className="relative">
            <button
                onClick={() => setIsOpen(!isOpen)}
                className="bg-gray-100 p-2 rounded-full text-gray-500 hover:text-gray-700 relative"
            >
                <Bell className="h-5 w-5" />
                {unreadCount > 0 && (
                    <span className="absolute top-0 right-0 block h-2.5 w-2.5 rounded-full ring-2 ring-white bg-red-400" />
                )}
            </button>

            {isOpen && (
                <div className="origin-top-right absolute right-0 mt-2 w-80 rounded-md shadow-lg bg-white ring-1 ring-black ring-opacity-5 z-50">
                    <div className="py-2 px-4 border-b flex justify-between items-center">
                        <h3 className="text-sm font-medium text-gray-900">Notifications ({unreadCount})</h3>
                    </div>
                    <div className="max-h-96 overflow-y-auto">
                        {notifications.length === 0 ? (
                            <p className="p-4 text-sm text-gray-500 text-center">No notifications</p>
                        ) : (
                            notifications.map(n => (
                                <div
                                    key={n.id}
                                    className={`px-4 py-3 border-b hover:bg-gray-50 cursor-pointer ${!n.isRead ? 'bg-blue-50/50' : ''}`}
                                    onClick={() => !n.isRead && markAsRead(n.id)}
                                >
                                    <p className={`text-sm ${!n.isRead ? 'font-medium text-gray-900' : 'text-gray-600'}`}>
                                        {n.message}
                                    </p>
                                    <p className="text-xs text-gray-400 mt-1">
                                        {new Date(n.createdAt).toLocaleString()}
                                    </p>
                                </div>
                            ))
                        )}
                    </div>
                </div>
            )}
        </div>
    );
}

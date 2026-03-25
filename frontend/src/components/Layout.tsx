import React, { useContext } from 'react';
import { Outlet, Link, useNavigate, useLocation } from 'react-router-dom';
import { AuthContext } from '../context/AuthContext';
import { LogOut, LayoutDashboard, Briefcase, CheckSquare, Bell } from 'lucide-react';
import NotificationsWrapper from './NotificationsWrapper';

export default function Layout() {
    const { user, logout } = useContext(AuthContext);
    const navigate = useNavigate();
    const location = useLocation();

    const navigation = [
        { name: 'Dashboard', href: '/', icon: LayoutDashboard },
        ...(user?.role === 'ADMIN' || user?.role === 'PROJECT_MANAGER' 
            ? [{ name: 'Projects', href: '/projects', icon: Briefcase }] 
            : []),
        { name: 'Tasks', href: '/tasks', icon: CheckSquare },
    ];

    return (
        <div className="min-h-screen bg-gray-50 flex">
            {/* Sidebar */}
            <div className="w-64 bg-white border-r flex flex-col hidden md:flex">
                <div className="h-16 flex items-center px-6 border-b">
                    <span className="text-xl font-bold tracking-tight text-blue-600">VelocityHQ</span>
                </div>
                <div className="flex-1 overflow-y-auto py-4">
                    <nav className="space-y-1 px-3">
                        {navigation.map((item) => {
                            const active = location.pathname === item.href || (item.href !== '/' && location.pathname.startsWith(item.href));
                            return (
                                <Link
                                    key={item.name}
                                    to={item.href}
                                    className={`${active ? 'bg-blue-50 text-blue-700' : 'text-gray-700 hover:bg-gray-100'} flex items-center px-3 py-2 text-sm font-medium rounded-md`}
                                >
                                    <item.icon className={`${active ? 'text-blue-500' : 'text-gray-400'} flex-shrink-0 -ml-1 mr-3 h-5 w-5`} />
                                    <span className="truncate">{item.name}</span>
                                </Link>
                            )
                        })}
                    </nav>
                </div>
                <div className="p-4 border-t">
                    <div className="flex items-center">
                        <div className="flex-1 shrink-0 overflow-hidden">
                            <p className="text-sm font-medium text-gray-900 truncate">{user?.name}</p>
                            <p className="text-xs text-gray-500 truncate">{user?.role?.replace('_', ' ')}</p>
                        </div>
                        <button onClick={logout} className="ml-2 bg-gray-100 hover:bg-gray-200 p-2 rounded-full text-gray-600">
                            <LogOut className="h-4 w-4" />
                        </button>
                    </div>
                </div>
            </div>

            {/* Main Content */}
            <div className="flex-1 flex flex-col min-w-0">
                <header className="bg-white shadow-sm h-16 flex items-center justify-between px-4 sm:px-6 lg:px-8 z-10">
                    <div className="md:hidden">
                       <span className="text-lg font-bold text-blue-600">VelocityHQ</span>
                    </div>
                    <div className="flex-1 flex justify-end items-center space-x-4">
                        {/* Notifications */}
                        <NotificationsWrapper />
                    </div>
                </header>
                <main className="flex-1 overflow-y-auto p-4 sm:p-6 lg:p-8">
                    <Outlet />
                </main>
            </div>
        </div>
    );
}

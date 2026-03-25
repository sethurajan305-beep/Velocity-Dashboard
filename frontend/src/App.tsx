import { useContext } from 'react';
import { BrowserRouter, Routes, Route, Navigate, useLocation } from 'react-router-dom';
import { AuthProvider, AuthContext } from './context/AuthContext';
import { SocketProvider } from './context/SocketContext';
import Login from './pages/Login';
import Register from './pages/Register';
import Layout from './components/Layout';
import Projects from './pages/Projects';
import Tasks from './pages/Tasks';
// Dashboards
import AdminDashboard from './pages/AdminDashboard';
import PMDashboard from './pages/PMDashboard';
import DevDashboard from './pages/DevDashboard';

const ProtectedRoute = ({ children, allowedRoles }: { children: JSX.Element, allowedRoles?: string[] }) => {
    const { user, isLoading } = useContext(AuthContext);
    const location = useLocation();

    if (isLoading) return <div className="flex items-center justify-center p-8 min-h-screen">Loading...</div>;

    if (!user) return <Navigate to="/login" state={{ from: location }} replace />;

    if (allowedRoles && !allowedRoles.includes(user.role)) {
        return <Navigate to="/" replace />;
    }

    return children;
};

const DashboardRouter = () => {
    const { user } = useContext(AuthContext);
    if (!user) return <Navigate to="/login" replace />;
    
    if (user.role === 'ADMIN') return <AdminDashboard />;
    if (user.role === 'PROJECT_MANAGER') return <PMDashboard />;
    return <DevDashboard />;
};

function App() {
  return (
    <AuthProvider>
      <SocketProvider>
        <BrowserRouter>
          <Routes>
            <Route path="/login" element={<Login />} />
            <Route path="/register" element={<Register />} />
            
            <Route path="/" element={<ProtectedRoute><Layout /></ProtectedRoute>}>
                <Route index element={<DashboardRouter />} />
                <Route path="projects" element={<Projects />} />
                <Route path="tasks" element={<Tasks />} />
            </Route>
            
            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </BrowserRouter>
      </SocketProvider>
    </AuthProvider>
  )
}

export default App;

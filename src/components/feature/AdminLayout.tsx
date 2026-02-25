import { useState, type ReactNode } from 'react';
import AdminSidebar from './AdminSidebar';
import ScrollToTop from '../common/ScrollToTop';

interface AdminLayoutProps {
    children: ReactNode;
}

const AdminLayout = ({ children }: AdminLayoutProps) => {
    const [isCollapsed, setIsCollapsed] = useState(false);

    return (
        <div className="flex min-h-screen bg-gray-50">
            <ScrollToTop />
            <AdminSidebar isCollapsed={isCollapsed} onToggle={() => setIsCollapsed(!isCollapsed)} />
            <main className={`flex-1 transition-all duration-300 ${isCollapsed ? 'ml-20' : 'ml-72'}`}>
                {children}
            </main>
        </div>
    );
};

export default AdminLayout;

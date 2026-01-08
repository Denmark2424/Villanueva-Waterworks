import type { ReactNode } from 'react';
import AdminSidebar from './AdminSidebar';
import ScrollToTop from '../common/ScrollToTop';

interface AdminLayoutProps {
    children: ReactNode;
}

const AdminLayout = ({ children }: AdminLayoutProps) => {
    return (
        <div className="flex min-h-screen bg-gray-50">
            <ScrollToTop />
            <AdminSidebar />
            <main className="flex-1 ml-72">
                {children}
            </main>
        </div>
    );
};

export default AdminLayout;

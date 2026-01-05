import type { ReactNode } from 'react';
import { useState } from 'react';
import AdminSidebar from './AdminSidebar';
import ScrollToTop from '../common/ScrollToTop';

interface AdminLayoutProps {
    children: ReactNode;
}

const AdminLayout = ({ children }: AdminLayoutProps) => {
    const [sidebarOpen, setSidebarOpen] = useState(false);

    return (
        <div className="flex min-h-screen bg-gray-50">
            <ScrollToTop />
            <AdminSidebar isOpen={sidebarOpen} onClose={() => setSidebarOpen(false)} />

            <main className="flex-1 lg:ml-72">
                {/* Mobile topbar with toggle */}
                <div className="lg:hidden flex items-center justify-between p-3 bg-white border-b">
                    <button onClick={() => setSidebarOpen(true)} aria-label="Open sidebar" className="p-2 rounded-md">
                        <i className="ri-menu-line text-2xl"></i>
                    </button>
                    <div className="font-semibold">Admin Portal</div>
                    <div />
                </div>

                {children}
            </main>
        </div>
    );
};

export default AdminLayout;

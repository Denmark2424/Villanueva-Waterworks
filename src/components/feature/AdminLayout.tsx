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

                {/* Mobile backdrop when sidebar is open */}
                {sidebarOpen && (
                    <button
                        aria-hidden="true"
                        onClick={() => setSidebarOpen(false)}
                        className="fixed inset-0 bg-black/40 z-40 lg:hidden"
                        tabIndex={-1}
                    />
                )}

                <main className="flex-1 lg:ml-72">
                    {/* Top header: compact on mobile, sticky on top */}
                    <div className="sticky top-0 z-30 bg-white border-b">
                        <div className="max-w-full flex items-center justify-between px-3 sm:px-6 py-2 sm:py-3">
                            <div className="flex items-center gap-3">
                                <button onClick={() => setSidebarOpen(true)} aria-label="Open sidebar" className="p-2 rounded-md lg:hidden">
                                    <i className="ri-menu-line text-2xl"></i>
                                </button>
                                <div className="text-sm sm:text-base font-semibold">Admin Portal</div>
                            </div>
                            <div className="flex items-center gap-3">
                                {/* placeholder for user/menu actions (kept compact) */}
                                <div className="hidden sm:flex items-center gap-3">
                                    <button className="p-2 rounded-md hover:bg-gray-50 focus:outline-none focus-visible:ring-2 focus-visible:ring-aqua">
                                        <i className="ri-search-line"></i>
                                    </button>
                                    <button className="p-2 rounded-md hover:bg-gray-50 focus:outline-none focus-visible:ring-2 focus-visible:ring-aqua">
                                        <i className="ri-notification-line"></i>
                                    </button>
                                </div>
                            </div>
                        </div>
                    </div>

                    <div className="p-4 sm:p-6">{children}</div>
                </main>
            </div>
    );
};

export default AdminLayout;

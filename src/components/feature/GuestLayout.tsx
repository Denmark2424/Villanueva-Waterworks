import type { ReactNode } from 'react';
import GuestNavbar from '../feature/GuestNavbar';
import Footer from '../feature/Footer';
import ScrollToTop from '../common/ScrollToTop';

interface GuestLayoutProps {
    children: ReactNode;
}

const GuestLayout = ({ children }: GuestLayoutProps) => {
    return (
        <div className="min-h-screen bg-white flex flex-col">
            <ScrollToTop />
            <GuestNavbar />
            <main className="flex-grow">
                {children}
            </main>
            <Footer />
        </div>
    );
};

export default GuestLayout;

import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../../contexts/AuthContext';

interface AdminSidebarProps {
  isOpen?: boolean;
  onClose?: () => void;
}

const AdminSidebar = ({ isOpen = false, onClose }: AdminSidebarProps) => {
  const location = useLocation();
  const navigate = useNavigate();
  const { user, logout } = useAuth();

  const menuItems = [
    { icon: 'ri-dashboard-line', label: 'Overview', path: '/4dm1n7p4n3l' },
    { icon: 'ri-bar-chart-line', label: 'Report Chart', path: '/4dm1n7p4n3l/ch4rt5v13w' },
    { icon: 'ri-file-list-3-line', label: 'Reports Management', path: '/4dm1n7p4n3l/m4n4g3r3p0rt5' },
    { icon: 'ri-alert-line', label: 'Interruptions', path: '/4dm1n7p4n3l/1nt3rrupt10n5' },
    { icon: 'ri-message-3-line', label: 'SMS Notifications', path: '/4dm1n7p4n3l/5m5n0t1fy' },
  ];

  const handleLogout = () => {
    logout();
    navigate('/');
  };

  return (
    <aside
      className={`fixed left-0 top-0 h-screen bg-ocean text-white flex flex-col shadow-2xl z-50 transform transition-transform duration-300 ${isOpen ? 'translate-x-0' : '-translate-x-full'} lg:translate-x-0 lg:static lg:h-auto w-64 sm:w-20 lg:w-72`}
    >
      {/* Mobile close button */}
      <div className="lg:hidden p-3 flex justify-end">
        <button onClick={onClose} aria-label="Close sidebar" className="p-2 rounded-md bg-white/10 hover:bg-white/20">
          <i className="ri-close-line text-lg"></i>
        </button>
      </div>
      <div className="p-4 sm:p-3 border-b border-white/10 flex items-center gap-3">
        <img
          src="/logo.jpg"
          alt="Logo"
          className="w-10 h-10 object-cover rounded-full"
        />
        <div className="hidden lg:block">
          <h2 className="font-bold text-lg">Admin Portal</h2>
          <p className="text-xs text-white/70">Villanueva Waterworks</p>
        </div>
      </div>

      <nav className="flex-1 py-4 overflow-y-auto" aria-label="Primary">
        {menuItems.map((item) => {
          const active = location.pathname === item.path;
          return (
            <Link
              key={item.path}
              to={item.path}
              onClick={() => onClose && onClose()}
              aria-current={active ? 'page' : undefined}
              className={`flex items-center gap-4 px-4 sm:px-3 py-3 sm:py-4 transition-all duration-200 cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-aqua ${active
                ? 'bg-aqua border-l-4 border-white text-white'
                : 'text-white/90 hover:bg-white/10 hover:text-white'
                }`}
            >
              <i className={`${item.icon} text-xl`} aria-hidden></i>
              <span className="hidden lg:inline font-medium">{item.label}</span>
            </Link>
          );
        })}
      </nav>

      <div className="p-4 sm:p-3 border-t border-white/10">
        <div className="flex items-center gap-3 mb-3">
          <div className="w-10 h-10 flex items-center justify-center bg-aqua rounded-full">
            <i className="ri-user-line text-lg" aria-hidden></i>
          </div>
          <div className="hidden lg:block flex-1">
            <p className="font-semibold text-sm">{user?.name}</p>
            <p className="text-xs text-white/70">{user?.email}</p>
          </div>
        </div>
        <button
          onClick={handleLogout}
          className="w-full py-2 bg-white/10 hover:bg-white/20 rounded-lg font-medium transition-all duration-200 flex items-center justify-center gap-2 whitespace-nowrap cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-white/50"
        >
          <i className="ri-logout-box-line" aria-hidden></i>
          <span className="hidden lg:inline">Logout</span>
        </button>
      </div>
    </aside>
  );
};

export default AdminSidebar;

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
      className={`fixed left-0 top-0 h-screen w-72 bg-ocean text-white flex flex-col shadow-2xl z-50 transform transition-transform duration-300 ${isOpen ? 'translate-x-0' : '-translate-x-full'} lg:translate-x-0 lg:static lg:h-auto`}
    >
      {/* Mobile close button */}
      <div className="lg:hidden p-4 flex justify-end">
        <button onClick={onClose} aria-label="Close sidebar" className="p-2 rounded-md bg-white/10 hover:bg-white/20">
          <i className="ri-close-line text-lg"></i>
        </button>
      </div>
      <div className="p-6 border-b border-white/10">
        <div className="flex items-center gap-3 mb-2">
          <img
            src="/logo.jpg"
            alt="Logo"
            className="w-10 h-10 object-cover rounded-full"
          />
          <div>
            <h2 className="font-bold text-lg">Admin Portal</h2>
            <p className="text-xs text-white/70">Villanueva Waterworks</p>
          </div>
        </div>
      </div>

      <nav className="flex-1 py-6 overflow-y-auto">
        {menuItems.map((item) => (
          <Link
            key={item.path}
            to={item.path}
            onClick={() => onClose && onClose()}
            className={`flex items-center gap-4 px-6 py-4 transition-all duration-300 cursor-pointer ${location.pathname === item.path
              ? 'bg-aqua border-l-4 border-white text-white'
              : 'text-white/80 hover:bg-white/10 hover:text-white'
              }`}
          >
            <i className={`${item.icon} text-xl`}></i>
            <span className="font-medium">{item.label}</span>
          </Link>
        ))}
      </nav>

      <div className="p-6 border-t border-white/10">
        <div className="flex items-center gap-3 mb-4">
          <div className="w-10 h-10 flex items-center justify-center bg-aqua rounded-full">
            <i className="ri-user-line text-lg"></i>
          </div>
          <div className="flex-1">
            <p className="font-semibold text-sm">{user?.name}</p>
            <p className="text-xs text-white/70">{user?.email}</p>
          </div>
        </div>
        <button
          onClick={handleLogout}
          className="w-full py-2 bg-white/10 hover:bg-white/20 rounded-lg font-medium transition-all duration-300 flex items-center justify-center gap-2 whitespace-nowrap cursor-pointer"
        >
          <i className="ri-logout-box-line"></i>
          Logout
        </button>
      </div>
    </aside>
  );
};

export default AdminSidebar;

import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../../contexts/AuthContext';

const AdminSidebar = () => {
  const location = useLocation();
  const navigate = useNavigate();
  const { user, logout } = useAuth();

  const menuItems = [
    { icon: 'ri-dashboard-line', label: 'Dashboard', path: '/4dm1n7p4n3l' },
    { icon: 'ri-bar-chart-line', label: 'Report Chart', path: '/4dm1n7p4n3l/ch4rt5v13w' },
    { icon: 'ri-file-list-3-line', label: 'Reports Management', path: '/4dm1n7p4n3l/m4n4g3r3p0rt5' },
    { icon: 'ri-alert-line', label: 'Interruptions', path: '/4dm1n7p4n3l/1nt3rrupt10n5' },
    { icon: 'ri-message-3-line', label: 'SMS Notifications', path: '/4dm1n7p4n3l/5m5n0t1fy' },
    { icon: 'ri-settings-3-line', label: 'Settings', path: '/4dm1n7p4n3l/53tt1ng5' },
  ];

  const handleLogout = () => {
    logout();
    navigate('/');
  };

  return (
    <aside className="fixed left-0 top-0 h-screen w-72 bg-ocean text-white flex flex-col shadow-2xl z-50">
      {/* Header */}
      <div className="p-4 border-b border-white/10 shrink-0">
        <div className="flex items-center gap-3">
          <img
            src="/logo.jpg"
            alt="Logo"
            className="w-9 h-9 object-cover rounded-full"
          />
          <div>
            <h2 className="font-bold text-base text-white">Admin Portal</h2>
            <p className="text-xs text-white/70">Villanueva Waterworks</p>
          </div>
        </div>
      </div>

      {/* Nav */}
      <nav className="flex-1 py-2 overflow-hidden">
        {menuItems.map((item) => (
          <Link
            key={item.path}
            to={item.path}
            className={`flex items-center gap-3 px-5 py-3 transition-all duration-300 cursor-pointer ${location.pathname === item.path
              ? 'bg-aqua border-l-4 border-white text-white'
              : 'text-white/80 hover:bg-white/10 hover:text-white'
              }`}
          >
            <i className={`${item.icon} text-lg`}></i>
            <span className="font-medium text-sm">{item.label}</span>
          </Link>
        ))}
      </nav>

      {/* Footer */}
      <div className="p-4 border-t border-white/10 shrink-0">
        <div className="flex items-center gap-3 mb-3">
          <div className="w-9 h-9 flex items-center justify-center bg-aqua rounded-full shrink-0">
            <i className="ri-user-line text-base"></i>
          </div>
          <div className="flex-1 min-w-0">
            <p className="font-semibold text-sm truncate">{user?.name}</p>
            <p className="text-xs text-white/70 truncate">{user?.username}</p>
          </div>
        </div>
        <button
          onClick={handleLogout}
          className="w-full py-2 bg-white/10 hover:bg-white/20 rounded-lg font-medium transition-all duration-300 flex items-center justify-center gap-2 text-sm whitespace-nowrap cursor-pointer"
        >
          <i className="ri-logout-box-line"></i>
          Logout
        </button>
      </div>
    </aside>
  );
};

export default AdminSidebar;

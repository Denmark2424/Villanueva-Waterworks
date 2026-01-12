import { useState, useEffect } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { useAuth } from '../../contexts/AuthContext';

const GuestNavbar = () => {
  const [isScrolled, setIsScrolled] = useState(false);
  const location = useLocation();
  const { user, logout } = useAuth();

  useEffect(() => {
    const handleScroll = () => {
      setIsScrolled(window.scrollY > 20);
    };
    handleScroll(); // Initial check
    window.addEventListener('scroll', handleScroll);
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  const navLinks = [
    { name: 'Home', path: '/' },
    { name: 'Submit Report', path: '/r3p0rt5ubm1t' },
    { name: 'Public Reports', path: '/v13w7r3p0rt5' },
    { name: 'Report Chart', path: '/v13w-ch4rt5' },
    { name: 'About', path: '/1nf04b0ut' },
    { name: 'FAQs', path: '/h3lp9u1d3' },
  ];

  return (
    <nav
      className={`fixed top-0 left-0 right-0 z-50 transition-all duration-300 ${isScrolled ? 'bg-white shadow-md' : 'bg-transparent'
        }`}
    >
      <div className={`max-w-7xl mx-auto px-6 transition-all duration-300 ${isScrolled ? 'py-3' : 'py-5'}`}>
        <div className="flex items-center justify-between">
          <Link to="/" className="flex items-center gap-3 group">
            <div className={`p-1.5 rounded-full transition-all duration-300 ${isScrolled ? 'bg-ocean/5' : 'bg-white/20'}`}>
              <img
                src="/logo.jpg"
                alt="Villanueva Waterworks Logo"
                className="w-10 h-10 object-cover rounded-full transition-transform duration-300 group-hover:scale-110"
              />
            </div>
            <span
              className={`font-bold text-xl tracking-tight transition-colors duration-300 ${isScrolled ? 'text-ocean' : 'text-white'
                }`}
            >
              Villanueva Waterworks
            </span>
          </Link>

          <div className="flex items-center gap-1">
            {/* Desktop links */}
            <div className="hidden md:flex items-center gap-1">
              {navLinks.map((link) => (
                <Link
                  key={link.path}
                  to={link.path}
                  onClick={() => {
                    if (location.pathname === link.path) {
                      window.scrollTo({ top: 0, behavior: 'smooth' });
                      window.location.reload();
                    }
                  }}
                  className={`px-5 py-2 rounded-full font-semibold transition-all duration-300 whitespace-nowrap cursor-pointer text-sm ${location.pathname === link.path
                    ? isScrolled
                      ? 'bg-aqua text-white shadow-md'
                      : 'bg-white text-ocean'
                    : isScrolled
                      ? 'text-ocean hover:bg-aqua/10'
                      : 'text-white hover:bg-white/10'
                    }`}
                >
                  {link.name}
                </Link>
              ))}

              <div className="ml-4 pl-4 border-l border-white/20 flex items-center gap-2">
                {user ? (
                  <>
                    {user.role === 'admin' && (
                      <Link
                        to="/4dm1n7p4n3l"
                        className={`px-5 py-2 rounded-full font-semibold text-sm transition-all duration-300 whitespace-nowrap cursor-pointer ${isScrolled
                          ? 'bg-ocean text-white shadow-md hover:bg-ocean-light'
                          : 'bg-white text-ocean hover:bg-white/90 shadow-lg'
                          }`}
                      >
                        Dashboard
                      </Link>
                    )}
                    <button
                      onClick={logout}
                      className={`px-5 py-2 rounded-full font-semibold text-sm transition-all duration-300 whitespace-nowrap cursor-pointer border ${isScrolled
                        ? 'border-ocean text-ocean hover:bg-ocean/5'
                        : 'border-white text-white hover:bg-white/10'
                        }`}
                    >
                      Logout
                    </button>
                  </>
                ) : (
                  <Link
                    to="/4cc355l0g1n"
                    className={`px-6 py-2 rounded-full font-bold text-sm transition-all duration-300 whitespace-nowrap cursor-pointer ${isScrolled
                      ? 'bg-aqua text-white shadow-md hover:bg-aqua-light'
                      : 'bg-white text-ocean hover:bg-white/90 shadow-lg'
                      }`}
                  >
                    Login
                  </Link>
                )}
              </div>
            </div>

            {/* Mobile menu button */}
            <MobileMenu isScrolled={isScrolled} navLinks={navLinks} user={user} logout={logout} location={location} />
          </div>
        </div>
      </div>
    </nav>
  );
};

// MobileMenu as a small inner component to keep file concise
const MobileMenu = ({ isScrolled, navLinks, user, logout, location }: any) => {
  const [open, setOpen] = useState(false);

  return (
    <div className="md:hidden">
      <button
        onClick={() => setOpen((s) => !s)}
        aria-label="Toggle menu"
        className={`p-2 rounded-md transition-colors ${isScrolled ? 'text-ocean bg-white/10' : 'text-white bg-white/10'}`}
      >
        <i className={`ri-menu-line text-2xl`}></i>
      </button>

      {open && (
        <div className="fixed inset-x-4 top-16 bg-white text-ocean rounded-lg shadow-lg p-4 z-40">
          <div className="flex flex-col">
            {navLinks.map((link: any) => (
              <Link
                key={link.path}
                to={link.path}
                onClick={() => {
                  if (location.pathname === link.path) {
                    window.scrollTo({ top: 0, behavior: 'smooth' });
                    window.location.reload();
                  }
                }}
                className="px-4 py-2 rounded-md font-medium hover:bg-gray-100"
              >
                {link.name}
              </Link>
            ))}

            <div className="mt-2 border-t pt-2">
              {user ? (
                <>
                  {user.role === 'admin' && (
                    <Link to="/4dm1n7p4n3l" className="block px-4 py-2 rounded-md font-medium hover:bg-gray-100">Dashboard</Link>
                  )}
                  <button onClick={() => logout()} className="w-full text-left px-4 py-2 rounded-md font-medium hover:bg-gray-100">Logout</button>
                </>
              ) : (
                <Link to="/4cc355l0g1n" className="block px-4 py-2 rounded-md font-medium hover:bg-gray-100">Login</Link>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default GuestNavbar;

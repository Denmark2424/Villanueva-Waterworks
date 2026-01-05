import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../../contexts/AuthContext';

const LoginPage = () => {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState('');
  const navigate = useNavigate();
  const { login, user } = useAuth();
  const [loading, setLoading] = useState(false);

  // Auto-redirect if already logged in
  if (user && user.role === 'admin') {
    navigate('/4dm1n7p4n3l');
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault(); // Stop form from reloading
    if (loading) return;

    setError('');
    setLoading(true);

    try {
      const success = await login(email, password);
      if (success) {
        // Navigation happens in the effect or here, but let's be explicit
        navigate('/4dm1n7p4n3l');
      } else {
        setError('Invalid email or password');
      }
    } catch (err) {
      setError('An error occurred during login');
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex">
      {/* Left Panel */}
      <div className="hidden lg:flex lg:w-5/12 bg-gradient-to-br from-ocean via-ocean-light to-aqua relative overflow-hidden">
        <div className="absolute inset-0">
          <img
            src="https://readdy.ai/api/search-image?query=modern%20water%20treatment%20facility%20with%20blue%20pipes%20and%20clean%20water%20flowing%20through%20transparent%20tubes%2C%20professional%20industrial%20photography%20with%20bright%20lighting%20and%20technical%20equipment%20visible&width=800&height=1200&seq=login-bg-1&orientation=portrait"
            alt="Water Infrastructure"
            className="w-full h-full object-cover object-top opacity-20"
          />
        </div>
        <div className="relative z-10 flex flex-col items-center justify-center w-full p-12 text-center">
          <img
            src="https://public.readdy.ai/ai/img_res/8a0b382a-a232-4d66-b141-1b1ec053e93f.png"
            alt="Villanueva Waterworks"
            className="w-32 h-32 object-contain mb-6"
          />
          <h2 className="font-serif font-bold text-white text-4xl mb-4">Villanueva Waterworks</h2>
          <p className="text-white/90 text-lg max-w-md">
            Admin Portal - Manage Water Service Operations
          </p>
        </div>
      </div>

      {/* Right Panel */}
      <div className="flex-1 flex items-center justify-center p-8 bg-white">
        <div className="w-full max-w-md">
          <div className="mb-8">
            <h1 className="font-serif font-bold text-ocean text-4xl mb-2">Admin Login</h1>
            <p className="text-gray-600">Sign in to access the admin portal</p>
          </div>

          {error && (
            <div className="mb-6 p-4 bg-red-50 border border-red-200 rounded-xl flex items-center gap-3">
              <i className="ri-error-warning-line text-red-500 text-xl"></i>
              <p className="text-red-700 text-sm">{error}</p>
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-5">
            <div>
              <label className="block text-sm font-semibold text-ocean mb-2">Email Address</label>
              <div className="relative">
                <i className="ri-mail-line absolute left-4 top-1/2 -translate-y-1/2 text-gray-400"></i>
                <input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  required
                  placeholder="Enter your email"
                  className="w-full pl-12 pr-4 py-3 border border-gray-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-aqua focus:border-transparent text-sm"
                />
              </div>
            </div>

            <div>
              <label className="block text-sm font-semibold text-ocean mb-2">Password</label>
              <div className="relative">
                <i className="ri-lock-line absolute left-4 top-1/2 -translate-y-1/2 text-gray-400"></i>
                <input
                  type={showPassword ? 'text' : 'password'}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  required
                  placeholder="Enter your password"
                  className="w-full pl-12 pr-12 py-3 border border-gray-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-aqua focus:border-transparent text-sm"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute right-4 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600 cursor-pointer"
                >
                  <i className={showPassword ? 'ri-eye-off-line' : 'ri-eye-line'}></i>
                </button>
              </div>
            </div>

            <div className="flex items-center justify-between">
              <label className="flex items-center gap-2 cursor-pointer">
                <input type="checkbox" className="w-4 h-4 text-aqua focus:ring-aqua rounded cursor-pointer" />
                <span className="text-sm text-gray-600">Remember me</span>
              </label>
              <a href="#" className="text-sm text-aqua hover:text-aqua-light font-medium cursor-pointer">
                Forgot Password?
              </a>
            </div>

            <button
              type="submit"
              disabled={loading}
              className={`w-full py-3 bg-aqua text-white rounded-xl font-semibold hover:bg-aqua-light transition-all duration-300 shadow-lg hover:shadow-xl whitespace-nowrap cursor-pointer flex items-center justify-center ${loading ? 'opacity-75 cursor-not-allowed' : ''
                }`}
            >
              {loading ? (
                <>
                  <i className="ri-loader-4-line animate-spin mr-2"></i>
                  Logging in...
                </>
              ) : (
                'Login'
              )}
            </button>
          </form>


          <div className="mt-8 text-center">
            <Link to="/" className="text-sm text-gray-600 hover:text-aqua cursor-pointer">
              <i className="ri-arrow-left-line mr-1"></i>
              Back to Home
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
};

export default LoginPage;
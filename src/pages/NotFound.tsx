import { Link } from 'react-router-dom';

export default function NotFound() {
  return (
    <div className="flex flex-col items-center justify-center min-h-screen text-center px-6 bg-gray-50">
      <div className="w-24 h-24 bg-aqua/10 rounded-full flex items-center justify-center mb-8">
        <i className="ri-error-warning-line text-5xl text-aqua"></i>
      </div>
      <h1 className="text-6xl font-bold text-ocean mb-4">404</h1>
      <h2 className="text-2xl font-bold text-gray-800 mb-4">Page Not Found</h2>
      <p className="max-w-md text-gray-600 mb-10 leading-relaxed text-lg">
        The page you are looking for might have been removed, had its name changed, or is temporarily unavailable.
      </p>
      <Link
        to="/"
        className="px-8 py-3 bg-ocean text-white rounded-xl font-bold hover:bg-ocean-light transition-all duration-300 shadow-lg hover:shadow-xl inline-flex items-center gap-2"
      >
        <i className="ri-home-4-line"></i>
        Back to Home
      </Link>
    </div>
  );
}
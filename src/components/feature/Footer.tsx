import { Link } from 'react-router-dom';

const Footer = () => {
  return (
    <footer className="bg-ocean-dark text-white">
      <div className="max-w-7xl mx-auto px-6 py-12">
        <div className="grid grid-cols-1 md:grid-cols-4 gap-8">
          <div>
            <div className="flex items-center gap-3 mb-4">
              <img
                src="/logo.jpg"
                alt="Villanueva Waterworks"
                className="w-10 h-10 object-cover rounded-full"
              />
              <span className="font-bold text-lg">Villanueva Waterworks</span>
            </div>
            <p className="text-gray-300 text-sm leading-relaxed">
              Reliable water service management for our community
            </p>
          </div>

          <div>
            <h3 className="font-semibold text-white mb-4">Quick Links</h3>
            <ul className="space-y-2">
              <li>
                <Link to="/" className="text-gray-300 hover:text-aqua transition-colors duration-300 text-sm cursor-pointer">
                  Home
                </Link>
              </li>
              <li>
                <Link to="/r3p0rt5ubm1t" className="text-gray-300 hover:text-aqua transition-colors duration-300 text-sm cursor-pointer">
                  Submit Report
                </Link>
              </li>
              <li>
                <Link to="/v13w7r3p0rt5" className="text-gray-300 hover:text-aqua transition-colors duration-300 text-sm cursor-pointer">
                  Public Reports
                </Link>
              </li>
              <li>
                <Link to="/v13w-ch4rt5" className="text-gray-300 hover:text-aqua transition-colors duration-300 text-sm cursor-pointer">
                  Report Chart
                </Link>
              </li>
              <li>
                <Link to="/1nf04b0ut" className="text-gray-300 hover:text-aqua transition-colors duration-300 text-sm cursor-pointer">
                  About
                </Link>
              </li>
              <li>
                <Link to="/h3lp9u1d3" className="text-gray-300 hover:text-aqua transition-colors duration-300 text-sm cursor-pointer">
                  FAQs
                </Link>
              </li>
            </ul>
          </div>

          <div>
            <h3 className="font-semibold text-white mb-4">Services</h3>
            <ul className="space-y-2">
              <li className="text-gray-300 text-sm">Water Supply</li>
              <li className="text-gray-300 text-sm">Incident Reporting</li>
              <li className="text-gray-300 text-sm">Maintenance Services</li>
              <li className="text-gray-300 text-sm">Customer Support</li>
            </ul>
          </div>

          <div>
            <h3 className="font-semibold text-white mb-4">Contact Us</h3>
            <ul className="space-y-3">
              <li className="flex items-start gap-2 text-gray-300 text-sm">
                <i className="ri-map-pin-line text-aqua mt-1"></i>
                <span>Looc, Villanueva, Misamis Oriental</span>
              </li>
              <li className="flex items-center gap-2 text-gray-300 text-sm">
                <i className="ri-phone-line text-aqua"></i>
                <span>0917 162 9094</span>
              </li>
              <li className="flex items-center gap-2 text-gray-300 text-sm">
                <i className="ri-mail-line text-aqua"></i>
                <span>villanuevawaterworks@gmail.com</span>
              </li>
            </ul>
            <div className="flex gap-3 mt-4">
              <a href="https://www.facebook.com/VillanuevaWaterworks" className="w-8 h-8 flex items-center justify-center bg-aqua/20 hover:bg-aqua rounded-full transition-colors duration-300 cursor-pointer">
                <i className="ri-facebook-fill text-sm"></i>
              </a>
            </div>
          </div>
        </div>

        <div className="border-t border-white/10 mt-8 pt-6 flex flex-col md:flex-row justify-between items-center gap-4">
          <p className="text-gray-400 text-sm">
            © 2025 Villanueva Waterworks System. All rights reserved.
          </p>
        </div>
      </div>
    </footer>
  );
};

export default Footer;

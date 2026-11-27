import { Link } from 'react-router-dom';
import { Mail, MapPin, Phone } from 'lucide-react';

export function Footer() {
  return (
    <footer className="bg-emerald-950 text-emerald-100 border-t-4 border-amber-400 mt-auto">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 py-12 grid grid-cols-1 md:grid-cols-4 gap-8">
        <div>
          <Link to="/" className="font-display text-xl font-extrabold text-amber-300">
            Nearby Price
          </Link>
          <p className="mt-3 text-sm text-emerald-200/85 leading-relaxed">
            Real-time verified grocery price comparison connecting Chennai households with trusted neighbourhood kirana and vegetable stores.
          </p>
        </div>

        <div>
          <h3 className="text-sm font-semibold text-amber-300 mb-3">For Shoppers</h3>
          <ul className="space-y-2 text-sm">
            <li>
              <Link to="/products" className="hover:text-white transition-colors">
                Product Catalogue
              </Link>
            </li>
            <li>
              <Link to="/nearby-shops" className="hover:text-white transition-colors">
                Nearby Approved Shops
              </Link>
            </li>
            <li>
              <Link to="/compare" className="hover:text-white transition-colors">
                Compare Prices
              </Link>
            </li>
            <li>
              <Link to="/shopping-list" className="hover:text-white transition-colors">
                Smart Shopping List
              </Link>
            </li>
            <li>
              <Link to="/login" className="hover:text-white transition-colors">
                Customer Login
              </Link>
            </li>
            <li>
              <Link to="/register" className="hover:text-white transition-colors">
                Customer Registration
              </Link>
            </li>
          </ul>
        </div>

        <div>
          <h3 className="text-sm font-semibold text-orange-300 mb-3">Shop Partners &amp; Admin</h3>
          <ul className="space-y-2 text-sm">
            <li>
              <Link to="/shop-owner/register" className="hover:text-white transition-colors">
                Register Your Grocery Shop
              </Link>
            </li>
            <li>
              <Link to="/shop-owner/login" className="hover:text-white transition-colors">
                Shop Owner Login
              </Link>
            </li>
            <li>
              <Link to="/shop-owner/dashboard" className="hover:text-white transition-colors">
                Shop Owner Dashboard
              </Link>
            </li>
            <li>
              <Link to="/admin" className="hover:text-white transition-colors">
                Administrator Console
              </Link>
            </li>
          </ul>
        </div>

        <div>
          <h3 className="text-sm font-semibold text-amber-300 mb-3">Chennai Support</h3>
          <ul className="space-y-2.5 text-sm text-emerald-200/90">
            <li className="flex items-start gap-2">
              <MapPin className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
              <span>T. Nagar, Chennai, Tamil Nadu 600017</span>
            </li>
            <li className="flex items-center gap-2">
              <Phone className="w-4 h-4 text-orange-400 shrink-0" />
              <span>+91 44 2815 0000</span>
            </li>
            <li className="flex items-center gap-2">
              <Mail className="w-4 h-4 text-amber-300 shrink-0" />
              <span>support@nearbyprice.in</span>
            </li>
          </ul>
        </div>
      </div>
      <div className="border-t border-emerald-900">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 py-4 flex flex-col sm:flex-row items-center justify-between gap-2 text-xs text-emerald-300/80">
          <span>&copy; {new Date().getFullYear()} Nearby Price Chennai. Verified local grocery prices only.</span>
          <span>Serving Chennai, Tamil Nadu</span>
        </div>
      </div>
    </footer>
  );
}

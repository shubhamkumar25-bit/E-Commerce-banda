import React from 'react';
import { NavLink, useNavigate } from 'react-router-dom';
import {
  LayoutDashboard,
  Package,
  Layers,
  ShoppingBag,
  Users,
  Tag,
  BookOpen,
  Star,
  Settings,
  LogOut,
  ExternalLink,
  Award,
  X
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';

interface AdminSidebarProps {
  mobileOpen?: boolean;
  onClose?: () => void;
}

export const AdminSidebar: React.FC<AdminSidebarProps> = ({ mobileOpen = false, onClose }) => {
  const { logout, admin } = useAuth();
  const navigate = useNavigate();

  const handleLogout = () => {
    logout();
    navigate('/admin/login');
  };

  const menuItems = [
    { name: 'Dashboard', path: '/admin/dashboard', icon: LayoutDashboard },
    { name: 'Products', path: '/admin/products', icon: Package },
    { name: 'Categories', path: '/admin/categories', icon: Layers },
    { name: 'Orders', path: '/admin/orders', icon: ShoppingBag },
    { name: 'Customers', path: '/admin/customers', icon: Users },
    { name: 'Coupons', path: '/admin/coupons', icon: Tag },
    { name: 'Blogs & Articles', path: '/admin/blogs', icon: BookOpen },
    { name: 'Leadership & Partners', path: '/admin/leadership', icon: Award },
    { name: 'Customer Reviews', path: '/admin/reviews', icon: Star },
    { name: 'Store Settings', path: '/admin/settings', icon: Settings },
  ];

  const sidebarContent = (
    <aside className="w-64 bg-forest-dark text-cream flex flex-col h-full border-r border-gold/20 shrink-0">
      <div className="p-6 border-b border-cream/10 flex items-center justify-between">
        <div className="flex items-center gap-3">
          <img src="/jeevan-shaili-logo.png" alt="Jeevan Shaili Ayurveda emblem" className="w-9 h-9 object-contain" />
          <div>
            <h2 className="font-serif font-bold text-white tracking-wide text-sm">Jeevan Shaili</h2>
            <p className="text-[10px] text-gold uppercase tracking-widest font-semibold">Admin CMS</p>
          </div>
        </div>
        {onClose && (
          <button type="button" onClick={onClose} className="lg:hidden p-1 text-cream/70 hover:text-white" aria-label="Close menu">
            <X className="w-5 h-5" />
          </button>
        )}
      </div>

      <div className="px-6 py-3 bg-forest/40 border-b border-cream/10 text-xs">
        <p className="text-white font-bold truncate">{admin?.name || 'Administrator'}</p>
        <p className="text-[10px] text-gold truncate">{admin?.email || 'jeevanshailipvtltd@gmail.com'}</p>
      </div>

      <nav className="flex-1 p-4 space-y-1.5 overflow-y-auto">
        {menuItems.map((item) => (
          <NavLink
            key={item.name}
            to={item.path}
            onClick={onClose}
            className={({ isActive }) =>
              `flex items-center gap-3 px-4 py-2.5 rounded-xl text-xs font-bold transition ${
                isActive
                  ? 'bg-gold text-forest-dark shadow-sm'
                  : 'text-cream/80 hover:text-white hover:bg-forest'
              }`
            }
          >
            <item.icon className="w-4 h-4 shrink-0" />
            <span>{item.name}</span>
          </NavLink>
        ))}
      </nav>

      <div className="p-4 border-t border-cream/10 space-y-2">
        <a
          href="/"
          target="_blank"
          rel="noopener noreferrer"
          className="flex items-center justify-between px-4 py-2 rounded-xl text-xs font-semibold text-cream/70 hover:text-white hover:bg-forest transition"
        >
          <span>View Public Store</span>
          <ExternalLink className="w-3.5 h-3.5" />
        </a>

        <button
          type="button"
          onClick={handleLogout}
          className="w-full flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-bold text-red-300 hover:text-red-100 hover:bg-red-900/40 transition"
        >
          <LogOut className="w-4 h-4" />
          <span>Sign Out</span>
        </button>
      </div>
    </aside>
  );

  return (
    <>
      <div className="hidden lg:block sticky top-0 h-screen shrink-0">
        {sidebarContent}
      </div>

      {mobileOpen && (
        <div
          className="fixed inset-0 z-50 bg-black/50 backdrop-blur-sm lg:hidden flex"
          onClick={onClose}
        >
          <div className="h-full" onClick={(e) => e.stopPropagation()}>
            {sidebarContent}
          </div>
        </div>
      )}
    </>
  );
};

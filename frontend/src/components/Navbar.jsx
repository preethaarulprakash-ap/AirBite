import { useState } from 'react';
import { Link, NavLink, useNavigate } from 'react-router-dom';
import { Menu, Plane, Store, User, Users, LogOut, X } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { useAuth } from '../context/AuthContext';
import LanguageSelector from './LanguageSelector';

export default function Navbar() {
  const { t } = useTranslation();
  const { user, isPassenger, isOwner, logout } = useAuth();
  const navigate = useNavigate();
  const [open, setOpen] = useState(false);

  const handleLogout = () => {
    logout();
    setOpen(false);
    navigate('/');
  };

  const linkClass = ({ isActive }) =>
    `text-sm font-medium transition ${
      isActive ? 'text-white' : 'text-navy-200 hover:text-white'
    }`;

  return (
    <header className="sticky top-0 z-40 border-b border-white/10 bg-navy-900/95 text-white backdrop-blur-md">
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-4 sm:px-6 lg:px-8">
        <Link to="/" className="flex items-center gap-2.5 group">
          <div className="flex h-9 w-9 items-center justify-center rounded-lg border border-gold-400/50 bg-white text-navy-900 shadow-sm transition group-hover:bg-navy-50">
            <Plane className="h-5 w-5 -rotate-45" />
          </div>
          <div>
            <span className="font-display text-lg font-bold tracking-wider text-white">
              {t('brand.name')}
            </span>
          </div>
        </Link>

        {/* Desktop Nav */}
        <nav className="hidden items-center gap-5 md:flex">
          <NavLink to="/solo-bite" className={linkClass}>
            {t('nav.explore')}
          </NavLink>
          {isPassenger && (
            <NavLink to="/home" className={linkClass}>
              {t('nav.home')}
            </NavLink>
          )}
          {!isOwner && (
            <NavLink
              to="/meal-mate"
              className="inline-flex items-center gap-1.5 rounded-full border border-gold-400 bg-gold-500 px-3.5 py-1.5 text-xs font-bold text-navy-950 shadow-sm transition hover:bg-gold-400"
            >
              <Users className="h-3.5 w-3.5" />
              {t('nav.mealMate')}
            </NavLink>
          )}
          {isOwner && (
            <NavLink to="/owner" className={linkClass}>
              <span className="inline-flex items-center gap-1.5">
                <Store className="h-4 w-4 text-gold-400" />
                {t('nav.ownerDashboard')}
              </span>
            </NavLink>
          )}
        </nav>

        {/* Desktop Right */}
        <div className="hidden items-center gap-3 md:flex">
          <LanguageSelector dark />
          {!user ? (
            <>
              <Link
                to="/owner/register"
                className="text-xs font-semibold text-navy-200 transition hover:text-white"
              >
                {t('nav.partnerPortal')}
              </Link>
              <Link
                to="/login"
                className="rounded-lg border border-white/25 px-3.5 py-1.5 text-sm font-semibold text-white transition hover:bg-white/10"
              >
                {t('nav.login')}
              </Link>
              <Link
                to="/register"
                className="rounded-lg bg-white px-4 py-1.5 text-sm font-semibold text-navy-900 shadow-sm transition hover:bg-navy-100"
              >
                {t('nav.register')}
              </Link>
            </>
          ) : (
            <div className="flex items-center gap-2.5">
              {isPassenger && (
                <Link
                  to="/profile"
                  className="inline-flex items-center gap-1.5 rounded-lg border border-white/20 px-3 py-1.5 text-xs font-semibold text-white transition hover:bg-white/10"
                >
                  <User className="h-3.5 w-3.5" />
                  {user.name.split(' ')[0]}
                </Link>
              )}
              {isOwner && (
                <span className="rounded-lg border border-gold-400/40 bg-gold-500/15 px-3 py-1.5 text-xs font-semibold text-gold-400">
                  {user.name.split(' ')[0]}
                </span>
              )}
              <button
                onClick={handleLogout}
                className="inline-flex items-center gap-1.5 rounded-lg border border-white/20 px-3 py-1.5 text-xs font-semibold text-navy-100 transition hover:bg-white/10 hover:text-white"
              >
                <LogOut className="h-3.5 w-3.5" />
                {t('nav.logout')}
              </button>
            </div>
          )}
        </div>

        {/* Mobile Menu Button */}
        <div className="flex items-center gap-2 md:hidden">
          <LanguageSelector dark />
          <button
            onClick={() => setOpen((v) => !v)}
            className="rounded-lg border border-white/20 p-2 text-white"
            aria-label="Toggle Menu"
          >
            {open ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>
      </div>

      {/* Mobile Dropdown */}
      {open && (
        <div className="border-t border-white/10 bg-navy-950 px-4 py-4 md:hidden">
          <div className="flex flex-col gap-3">
            <Link to="/solo-bite" onClick={() => setOpen(false)} className="text-sm font-medium text-white">
              {t('nav.explore')}
            </Link>
            {!isOwner && (
              <Link
                to="/meal-mate"
                onClick={() => setOpen(false)}
                className="inline-flex w-fit items-center gap-1.5 rounded-full bg-gold-500 px-3.5 py-1.5 text-xs font-bold text-navy-950"
              >
                <Users className="h-3.5 w-3.5" />
                {t('nav.mealMate')}
              </Link>
            )}
            {isPassenger && (
              <>
                <Link to="/home" onClick={() => setOpen(false)} className="text-sm font-medium text-white">
                  {t('nav.home')}
                </Link>
                <Link to="/profile" onClick={() => setOpen(false)} className="text-sm font-medium text-white">
                  {t('nav.profile')}
                </Link>
              </>
            )}
            {isOwner && (
              <Link to="/owner" onClick={() => setOpen(false)} className="text-sm font-medium text-gold-400">
                {t('nav.ownerDashboard')}
              </Link>
            )}
            <div className="mt-2 flex flex-col gap-2 border-t border-white/10 pt-3">
              {!user ? (
                <>
                  <Link to="/login" onClick={() => setOpen(false)} className="btn-outline-white w-full">
                    {t('nav.login')}
                  </Link>
                  <Link
                    to="/register"
                    onClick={() => setOpen(false)}
                    className="inline-flex w-full items-center justify-center rounded-lg bg-white px-4 py-2.5 text-sm font-semibold text-navy-900"
                  >
                    {t('nav.register')}
                  </Link>
                  <Link
                    to="/owner/register"
                    onClick={() => setOpen(false)}
                    className="text-center text-xs font-medium text-navy-200 underline"
                  >
                    {t('nav.partnerPortal')}
                  </Link>
                </>
              ) : (
                <button onClick={handleLogout} className="btn-outline-white w-full">
                  <LogOut className="h-4 w-4" />
                  {t('nav.logout')}
                </button>
              )}
            </div>
          </div>
        </div>
      )}
    </header>
  );
}

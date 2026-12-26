import { useRef } from 'react';
import { Link, NavLink, Outlet, useNavigate } from 'react-router-dom';
import { PRODUCT_NAME } from '../config/brand';
import { useTheme } from '../context/ThemeContext';
import { useAuth } from '../context/AuthContext';
import NotificationBell from '../components/NotificationBell';
import { MoonIcon, SummitIcon, SunIcon } from '../components/icons';

export default function AppLayout() {
  const { theme, toggleTheme } = useTheme();
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const main = useRef(null);

  async function handleLogout() {
    await logout();
    navigate('/');
  }

  const linkClass = 'rounded-md px-3 py-1.5 text-sm hover:bg-sunken';
  const navClass = ({ isActive }) => `${linkClass} ${isActive ? 'bg-primary-soft font-semibold text-primary' : ''}`;

  return (
    <div className="min-h-screen overflow-x-clip">
      {/* A real #main link would change the URL, and the issue list reacts to that */}
      <a
        href="#main"
        onClick={(e) => {
          e.preventDefault();
          main.current.focus();
        }}
        className="btn btn-secondary sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-50 focus:px-4 focus:py-2"
      >
        Skip to content
      </a>
      <header className="border-b border-line">
        <nav
          className={`mx-auto flex min-h-14 max-w-6xl items-center justify-between gap-x-1 px-4 ${user ? 'flex-wrap pt-2' : ''}`}
        >
          <Link to="/" className="flex items-center gap-2 font-heading text-lg font-extrabold leading-tight text-primary">
            <SummitIcon className="h-6 w-6 shrink-0" />
            {PRODUCT_NAME}
          </Link>

          {user && (
            // A row of their own, so that they fit whatever the product is called.
            // On phones that row scrolls sideways, so the page itself never does.
            <div className="order-last flex w-full items-center gap-1 overflow-x-auto whitespace-nowrap py-2 sm:-ml-3 sm:flex-wrap sm:overflow-visible">
              <NavLink to="/issues" className={navClass}>Issues</NavLink>
              <NavLink to="/projects" className={navClass}>Projects</NavLink>
              <NavLink to="/bookmarks" className={navClass}>Bookmarks</NavLink>
              <NavLink to="/my-contributions" className={navClass}>My contributions</NavLink>
              <NavLink to="/pull-requests" className={navClass}>Pull requests</NavLink>
              <NavLink to="/dashboard" className={navClass}>Dashboard</NavLink>
              <NavLink to="/organizations" className={navClass}>Organizations</NavLink>
              <NavLink to={`/users/${user.username}`} className={navClass}>@{user.username}</NavLink>
              <NavLink to="/settings" className={navClass}>Settings</NavLink>
              <button onClick={handleLogout} className={linkClass}>
                Log out
              </button>
            </div>
          )}

          <div className="flex shrink-0 items-center gap-1 whitespace-nowrap">
            {user ? (
              <NotificationBell />
            ) : (
              <>
                <Link to="/login" className={linkClass}>
                  Log in
                </Link>
                <Link to="/register" className="btn btn-primary px-3 py-1.5">
                  Sign up
                </Link>
              </>
            )}
            <button
              onClick={toggleTheme}
              aria-label={`Switch to ${theme === 'dark' ? 'light' : 'dark'} mode`}
              className="btn btn-secondary px-3 py-1.5 ml-2"
            >
              {theme === 'dark' ? <SunIcon /> : <MoonIcon />}
            </button>
          </div>
        </nav>
      </header>
      <main id="main" ref={main} tabIndex={-1} className="mx-auto max-w-6xl px-4 py-10 outline-none">
        <Outlet />
      </main>
    </div>
  );
}

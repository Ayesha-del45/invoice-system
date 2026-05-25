import React from 'react';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext.jsx';
import { useSync } from '../../context/SyncContext.jsx';
import ThemeToggle from '../common/ThemeToggle.jsx';
import { 
  LogOut, 
  Wifi, 
  WifiOff, 
  RefreshCw, 
  LayoutDashboard, 
  MapPin, 
  ListFilter, 
  AlertOctagon, 
  Database,
  Users,
  Activity
} from 'lucide-react';

const Layout = ({ children }) => {
  const { user, logout } = useAuth();
  const { isOnline, pendingCount, isSyncing, triggerSync } = useSync();
  const navigate = useNavigate();
  const location = useLocation();

  const handleLogout = async () => {
    await logout();
    navigate('/login');
  };

  const isActive = (path) => location.pathname === path;

  return (
    <div style={{ display: 'flex', minHeight: '100vh', backgroundColor: 'hsl(var(--background))' }}>
      
      {/* Sidebar Navigation */}
      <aside style={{
        width: '260px',
        backgroundColor: 'hsl(var(--card))',
        borderRight: '1px solid hsl(var(--border))',
        padding: '24px',
        display: 'flex',
        flexDirection: 'column',
        gap: '30px',
        zIndex: 10
      }}>
        {/* Brand Title */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: '4px' }}>
          <h2 style={{ fontSize: '20px', color: 'hsl(var(--primary))', fontFamily: 'var(--font-display)', fontWeight: 700 }}>
            FIELD VISIT
          </h2>
          <span style={{ fontSize: '11px', color: 'hsl(var(--muted-foreground))', fontWeight: 600, letterSpacing: '0.05em' }}>
            OFFLINE FIRST SYSTEM
          </span>
        </div>

        {/* User Badge */}
        {user && (
          <div style={{
            display: 'flex',
            alignItems: 'center',
            gap: '12px',
            padding: '12px',
            backgroundColor: 'hsl(var(--secondary))',
            borderRadius: 'var(--radius)',
            border: '1px solid hsl(var(--border))'
          }}>
            <div style={{
              width: '36px',
              height: '36px',
              borderRadius: '50%',
              backgroundColor: 'hsl(var(--primary) / 0.1)',
              color: 'hsl(var(--primary))',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              fontWeight: 600
            }}>
              {user.name.charAt(0).toUpperCase()}
            </div>
            <div style={{ display: 'flex', flexDirection: 'column', minWidth: 0 }}>
              <span style={{ fontSize: '13px', fontWeight: 600, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                {user.name}
              </span>
              <span style={{ fontSize: '11px', color: 'hsl(var(--muted-foreground))', textTransform: 'capitalize' }}>
                {user.role.replace('_', ' ')}
              </span>
            </div>
          </div>
        )}

        {/* Sidebar Links */}
        <nav style={{ display: 'flex', flexDirection: 'column', gap: '6px', flex: 1 }}>
          {user?.role === 'field_agent' && (
            <>
              <Link to="/" className={`sidebar-link ${isActive('/') ? 'active' : ''}`}>
                <LayoutDashboard size={18} />
                <span>Dashboard</span>
              </Link>
              <Link to="/create-visit" className={`sidebar-link ${isActive('/create-visit') ? 'active' : ''}`}>
                <MapPin size={18} />
                <span>New Visit</span>
              </Link>
              <Link to="/queue" className={`sidebar-link ${isActive('/queue') ? 'active' : ''}`} style={{ display: 'flex', width: '100%' }}>
                <Database size={18} />
                <span>Offline Queue</span>
                {pendingCount > 0 && (
                  <span style={{
                    marginLeft: 'auto',
                    backgroundColor: 'hsl(var(--warning))',
                    color: 'white',
                    fontSize: '10px',
                    fontWeight: 700,
                    padding: '2px 6px',
                    borderRadius: '9999px'
                  }}>
                    {pendingCount}
                  </span>
                )}
              </Link>
              <Link to="/failed-sync" className={`sidebar-link ${isActive('/failed-sync') ? 'active' : ''}`}>
                <AlertOctagon size={18} />
                <span>Failed Syncs</span>
              </Link>
            </>
          )}

          {user?.role === 'admin' && (
            <>
              <Link to="/" className={`sidebar-link ${isActive('/') ? 'active' : ''}`}>
                <LayoutDashboard size={18} />
                <span>Admin Panel</span>
              </Link>
              <Link to="/admin/visits" className={`sidebar-link ${isActive('/admin/visits') ? 'active' : ''}`}>
                <ListFilter size={18} />
                <span>All Visits</span>
              </Link>
              <Link to="/admin/agents" className={`sidebar-link ${isActive('/admin/agents') ? 'active' : ''}`}>
                <Users size={18} />
                <span>Agent Activity</span>
              </Link>
              <Link to="/admin/sync-logs" className={`sidebar-link ${isActive('/admin/sync-logs') ? 'active' : ''}`}>
                <Activity size={18} />
                <span>Sync Logs</span>
              </Link>
            </>
          )}
        </nav>

        {/* Logout Button */}
        <button onClick={handleLogout} className="sidebar-link sidebar-link-danger">
          <LogOut size={18} />
          <span>Sign Out</span>
        </button>
      </aside>

      {/* Main Content Area */}
      <div style={{ flex: 1, display: 'flex', flexDirection: 'column', minWidth: 0 }}>
        
        {/* Navbar / Top Bar */}
        <header style={{
          height: '70px',
          backgroundColor: 'hsl(var(--card))',
          borderBottom: '1px solid hsl(var(--border))',
          padding: '0 30px',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          zIndex: 5
        }}>
          <div>
            <h1 style={{ fontSize: '18px', fontFamily: 'var(--font-display)', fontWeight: 600 }}>
              {isActive('/') && 'Dashboard Summary'}
              {isActive('/create-visit') && 'Create Field Visit'}
              {isActive('/queue') && 'Local Queue Monitoring'}
              {isActive('/failed-sync') && 'Conflict & Sync Rejections'}
              {location.pathname.startsWith('/admin') && 'Management Controls'}
            </h1>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: '16px' }}>
            {/* Connection Indicator */}
            <div style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: '6px',
              padding: '6px 12px',
              borderRadius: 'var(--radius)',
              backgroundColor: isOnline ? 'hsl(var(--success) / 0.1)' : 'hsl(var(--warning) / 0.1)',
              color: isOnline ? 'hsl(var(--success))' : 'hsl(var(--warning))',
              fontSize: '13px',
              fontWeight: 600
            }}>
              {isOnline ? (
                <>
                  <Wifi size={16} />
                  <span>Online State</span>
                </>
              ) : (
                <>
                  <WifiOff size={16} />
                  <span>Offline Mode</span>
                </>
              )}
            </div>

            {/* Sync Now button */}
            {isOnline && pendingCount > 0 && (
              <button 
                onClick={triggerSync} 
                disabled={isSyncing}
                className="btn btn-primary"
                style={{ padding: '6px 12px', fontSize: '13px', borderRadius: 'var(--radius)' }}
              >
                <RefreshCw size={14} className={isSyncing ? 'animate-pulse-soft' : ''} style={{ transform: isSyncing ? 'rotate(180deg)' : 'none', transition: 'transform 1s' }} />
                <span>Sync ({pendingCount})</span>
              </button>
            )}

            {/* Theme Toggle */}
            <ThemeToggle />
          </div>
        </header>

        {/* Dynamic Page content */}
        <main style={{ flex: 1, padding: '40px', overflowY: 'auto' }}>
          {children}
        </main>
      </div>
    </div>
  );
};

export default Layout;

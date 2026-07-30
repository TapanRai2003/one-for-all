import React, { useState, useEffect } from 'react';
import { Outlet, NavLink, useNavigate, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { getAlerts } from '../api';

const navItems = [
  { section: 'Main', items: [
    { path: '/', label: 'Dashboard', icon: 'ti-layout-dashboard', exact: true, roles: ['admin', 'manager', 'nurse', 'care_worker', 'kitchen_staff', 'housekeeper'] },
    { path: '/residents', label: 'Residents', icon: 'ti-users', roles: ['admin', 'manager', 'nurse', 'care_worker'] },
    { path: '/care-records', label: 'Care Records', icon: 'ti-clipboard-list', roles: ['admin', 'manager', 'nurse', 'care_worker'] },
    { path: '/quick-log', label: 'Quick Log', icon: 'ti-bolt', roles: ['admin', 'manager', 'nurse', 'care_worker'] },
    { path: '/vitals', label: 'Vital Signs', icon: 'ti-heart-rate-monitor', roles: ['admin', 'manager', 'nurse'] },
    { path: '/mar', label: 'Medications (MAR)', icon: 'ti-pill', roles: ['admin', 'manager', 'nurse'] },
  ]},
  { section: 'Monitoring', items: [
    { path: '/compliance', label: 'Compliance', icon: 'ti-chart-bar', roles: ['admin', 'manager'] },
    { path: '/monitoring', label: 'Live Monitoring', icon: 'ti-activity', roles: ['admin', 'manager', 'nurse', 'care_worker'] },
    { path: '/alerts', label: 'Alerts', icon: 'ti-bell', badge: true, roles: ['admin', 'manager', 'nurse', 'care_worker'] },
  ]},
  { section: 'Operations', items: [
    { path: '/handover', label: 'Shift Handover', icon: 'ti-arrows-exchange', roles: ['admin', 'manager', 'nurse', 'care_worker'] },
    { path: '/messages', label: 'Messages', icon: 'ti-message', roles: ['admin', 'manager', 'nurse', 'care_worker', 'kitchen_staff', 'housekeeper'] },
    { path: '/housekeeping', label: 'Housekeeping', icon: 'ti-home-check', roles: ['admin', 'manager', 'housekeeper'] },
    { path: '/kitchen', label: 'Dietary & Meals', icon: 'ti-tools-kitchen-2', roles: ['admin', 'manager', 'kitchen_staff', 'nurse', 'care_worker'] },
  ]},
  { section: 'Admin', items: [
    { path: '/staff', label: 'Staff', icon: 'ti-user-circle', roles: ['admin', 'manager'] },
    { path: '/audit', label: 'Audit Log', icon: 'ti-list-details', roles: ['admin'] },
  ]},
];

const pageTitles = {
  '/': 'Dashboard',
  '/residents': 'Residents',
  '/care-records': 'Care Records',
  '/quick-log': 'Quick Care Log',
  '/vitals': 'Vital Signs',
  '/mar': 'Medication Administration Record',
  '/compliance': 'Care Compliance',
  '/monitoring': 'Live Monitoring',
  '/alerts': 'Alerts',
  '/handover': 'Shift Handover',
  '/messages': 'Messages',
  '/housekeeping': 'Housekeeping',
  '/kitchen': 'Dietary & Meals',
  '/staff': 'Staff Management',
  '/audit': 'Audit Log',
};

const roleLabel = {
  admin: 'Administrator', manager: 'Manager', nurse: 'Nurse',
  care_worker: 'Care Worker', kitchen_staff: 'Kitchen Staff', housekeeper: 'Housekeeper'
};

export default function Layout() {
  const { user, logoutUser } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [alertCount, setAlertCount] = useState(0);

  useEffect(() => {
    getAlerts().then(r => setAlertCount(r.data.length)).catch(() => {});
  }, [location]);

  const handleLogout = () => { logoutUser(); navigate('/login'); };

  const title = Object.entries(pageTitles).find(([path]) =>
    path === '/' ? location.pathname === '/' : location.pathname.startsWith(path)
  )?.[1] || 'One For All';

  const filteredNav = navItems
    .map(group => ({
      ...group,
      items: group.items.filter(item => item.roles.includes(user?.role))
    }))
    .filter(group => group.items.length > 0);

  const initials = user?.name?.split(' ').map(n => n[0]).join('').toUpperCase().slice(0, 2) || 'U';

  return (
    <div className="layout">
      <aside className="sidebar">
        <div className="sidebar-logo">
          <div className="wordmark">
            <span className="pip" />
            One For All
          </div>
          <div className="tagline">Care Home Management</div>
        </div>

        <nav className="sidebar-nav">
          {filteredNav.map(group => (
            <div key={group.section}>
              <div className="nav-section">{group.section}</div>
              {group.items.map(item => (
                <NavLink
                  key={item.path}
                  to={item.path}
                  end={item.exact}
                  className={({ isActive }) => `nav-item${isActive ? ' active' : ''}`}
                >
                  <i className={`ti ${item.icon}`} aria-hidden="true" />
                  {item.label}
                  {item.badge && alertCount > 0 && (
                    <span className="nav-badge">{alertCount}</span>
                  )}
                </NavLink>
              ))}
            </div>
          ))}
        </nav>

        <div className="sidebar-user">
          <div className="user-row">
            <div className="user-avatar">{initials}</div>
            <div>
              <div className="user-name">{user?.name}</div>
              <div className="user-role">{roleLabel[user?.role] || user?.role}</div>
            </div>
          </div>
          <button className="btn-signout" onClick={handleLogout}>
            <i className="ti ti-logout" aria-hidden="true" />
            Sign Out
          </button>
        </div>
      </aside>

      <div className="main-content">
        <header className="topbar">
          <div className="topbar-left">
            <span className="topbar-title">{title}</span>
          </div>
          <div className="topbar-right">
            <div className="shift-pill">
              <span className="dot" />
              Day Shift Active
            </div>
            <span className="topbar-date">
              {new Date().toLocaleDateString('en-GB', { weekday: 'short', day: 'numeric', month: 'short', year: 'numeric' })}
            </span>
          </div>
        </header>
        <main className="page">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
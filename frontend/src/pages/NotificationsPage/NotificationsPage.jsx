import { useState, useEffect } from 'react';
import { notificationsAPI } from '../../api/notifications.js';
import './NotificationsPage.css';

const IconDanger = () => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <circle cx="12" cy="12" r="10" />
    <line x1="12" y1="8" x2="12" y2="12" />
    <line x1="12" y1="16" x2="12.01" y2="16" />
  </svg>
);

const IconWarning = () => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <path d="M10.29 3.86L1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z" />
    <line x1="12" y1="9" x2="12" y2="13" />
    <line x1="12" y1="17" x2="12.01" y2="17" />
  </svg>
);

const IconInfo = () => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <circle cx="12" cy="12" r="10" />
    <line x1="12" y1="16" x2="12" y2="12" />
    <line x1="12" y1="8" x2="12.01" y2="8" />
  </svg>
);

const IconSuccess = () => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <path d="M22 11.08V12a10 10 0 1 1-5.93-9.14" />
    <polyline points="22 4 12 14.01 9 11.01" />
  </svg>
);

export default function NotificationsPage() {
  const [notifications, setNotifications] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    fetchNotifications();
  }, []);

  const fetchNotifications = async () => {
    try {
      setLoading(true);
      const data = await notificationsAPI.getNotifications();
      setNotifications(data);
    } catch (err) {
      setError('Failed to fetch notifications.');
    } finally {
      setLoading(false);
    }
  };

  const getIcon = (type) => {
    switch (type) {
      case 'danger': return <IconDanger />;
      case 'warning': return <IconWarning />;
      case 'info': return <IconInfo />;
      case 'success': return <IconSuccess />;
      default: return <IconInfo />;
    }
  };

  const formatDate = (isoStr) => {
    return new Date(isoStr).toLocaleString('en-IN', {
      day: 'numeric',
      month: 'short',
      hour: 'numeric',
      minute: '2-digit'
    });
  };

  if (loading) {
    return (
      <div className="notifications-page">
        <div className="header">
          <h1>Alerts & Notifications</h1>
          <p>Stay updated on your financial health</p>
        </div>
        <div className="loading-screen" style={{ minHeight: '300px' }}>
          <div className="spinner" />
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="notifications-page">
        <div className="error-message">{error}</div>
      </div>
    );
  }

  return (
    <div className="notifications-page fade-in">
      <div className="header">
        <h1>Alerts & Notifications</h1>
        <p>Stay updated on your financial health</p>
      </div>

      {notifications.length === 0 ? (
        <div className="notifications-empty">
          No notifications at the moment.
        </div>
      ) : (
        <div className="notifications-list">
          {notifications.map((notif) => (
            <div key={notif.id} className={`notification-card ${notif.type}`}>
              <div className="notification-icon">
                {getIcon(notif.type)}
              </div>
              <div className="notification-content">
                <div className="notification-title">
                  {notif.title}
                  <span className="notification-time">{formatDate(notif.timestamp)}</span>
                </div>
                <div className="notification-message">
                  {notif.message}
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

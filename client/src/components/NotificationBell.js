import React, { useState, useEffect } from 'react';
import { API } from '../App';

function NotificationBell({ user }) {
  const [notifications, setNotifications] = useState([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [showPanel, setShowPanel] = useState(false);
  const [loading, setLoading] = useState(false);

  // Add CSS animation
  const style = document.createElement('style');
  if (!document.head.querySelector('style[data-notification-bell]')) {
    style.setAttribute('data-notification-bell', 'true');
    style.textContent = `
      @keyframes slideIn {
        from {
          transform: translateX(100%);
          opacity: 0;
        }
        to {
          transform: translateX(0);
          opacity: 1;
        }
      }
      @keyframes slideOut {
        from {
          transform: translateX(0);
          opacity: 1;
        }
        to {
          transform: translateX(100%);
          opacity: 0;
        }
      }
      @media (max-width: 768px) {
        .notification-panel {
          max-width: 100% !important;
        }
      }
    `;
    document.head.appendChild(style);
  }

  // Fetch unread notifications on component mount and periodically
  useEffect(() => {
    if (user?.role === 'ADMIN') {
      fetchUnreadCount();
      const interval = setInterval(fetchUnreadCount, 30000); // Poll every 30 seconds
      return () => clearInterval(interval);
    }
  }, [user]);

  const fetchUnreadCount = async () => {
    try {
      const res = await API.get('/notifications/count/unread');
      setUnreadCount(res.data.unreadCount);
    } catch (err) {
      console.error('Error fetching unread count:', err);
    }
  };

  const fetchNotifications = async () => {
    try {
      setLoading(true);
      const res = await API.get('/notifications?limit=20');
      setNotifications(res.data.notifications);
    } catch (err) {
      console.error('Error fetching notifications:', err);
    } finally {
      setLoading(false);
    }
  };

  const handleBellClick = () => {
    setShowPanel(!showPanel);
    if (!showPanel) {
      fetchNotifications();
    }
  };

  const handleMarkAsRead = async (notificationId) => {
    try {
      await API.put(`/notifications/${notificationId}/read`);
      setNotifications(notifications.map(n =>
        n.id === notificationId ? { ...n, is_read: 1 } : n
      ));
      fetchUnreadCount();
    } catch (err) {
      console.error('Error marking as read:', err);
    }
  };

  const handleMarkAllAsRead = async () => {
    try {
      await API.put('/notifications/read-all');
      setNotifications(notifications.map(n => ({ ...n, is_read: 1 })));
      setUnreadCount(0);
    } catch (err) {
      console.error('Error marking all as read:', err);
    }
  };

  const handleDeleteNotification = async (notificationId) => {
    try {
      await API.delete(`/notifications/${notificationId}`);
      setNotifications(notifications.filter(n => n.id !== notificationId));
      fetchUnreadCount();
    } catch (err) {
      console.error('Error deleting notification:', err);
    }
  };

  if (user?.role !== 'ADMIN') {
    return null;
  }

  return (
    <div style={{ position: 'relative', display: 'inline-block' }}>
      {/* Bell Icon */}
      <button
        onClick={handleBellClick}
        style={{
          background: 'none',
          border: 'none',
          fontSize: '24px',
          cursor: 'pointer',
          position: 'relative',
          padding: '8px'
        }}
        title="Notifications"
      >
        🔔
        {unreadCount > 0 && (
          <span style={{
            position: 'absolute',
            top: '0',
            right: '0',
            background: '#e74c3c',
            color: 'white',
            borderRadius: '50%',
            width: '24px',
            height: '24px',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            fontSize: '12px',
            fontWeight: 'bold'
          }}>
            {unreadCount > 99 ? '99+' : unreadCount}
          </span>
        )}
      </button>

      {/* Notification Panel */}
      {showPanel && (
        <div style={{
          position: 'fixed',
          top: '0',
          left: '0',
          right: '0',
          bottom: '0',
          background: 'rgba(0,0,0,0.5)',
          zIndex: 999,
          display: 'flex',
          justifyContent: 'flex-end'
        }} onClick={() => setShowPanel(false)}>
          <div style={{
            position: 'relative',
            width: '100%',
            maxWidth: '450px',
            height: '100vh',
            background: 'white',
            boxShadow: '-4px 0 12px rgba(0,0,0,0.15)',
            overflow: 'hidden',
            display: 'flex',
            flexDirection: 'column',
            animation: 'slideIn 0.3s ease-out'
          }} onClick={(e) => e.stopPropagation()}>
          {/* Header */}
          <div style={{
            padding: '12px 16px',
            borderBottom: '1px solid #eee',
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            background: '#f9f9f9'
          }}>
            <h3 style={{ margin: 0, fontSize: '16px' }}>Notifications</h3>
            {unreadCount > 0 && (
              <button
                onClick={handleMarkAllAsRead}
                style={{
                  background: 'none',
                  border: 'none',
                  color: '#3498db',
                  cursor: 'pointer',
                  fontSize: '12px',
                  textDecoration: 'underline'
                }}
              >
                Mark all as read
              </button>
            )}
          </div>

          {/* Content */}
          <div style={{
            flex: 1,
            overflowY: 'auto',
            overflowX: 'hidden'
          }}>
            {loading ? (
              <div style={{ padding: '20px', textAlign: 'center', color: '#999' }}>
                Loading...
              </div>
            ) : notifications.length === 0 ? (
              <div style={{ padding: '20px', textAlign: 'center', color: '#999' }}>
                No notifications
              </div>
            ) : (
              notifications.map(notification => (
                <div
                  key={notification.id}
                  style={{
                    padding: '12px 16px',
                    borderBottom: '1px solid #eee',
                    background: notification.is_read ? 'white' : '#f0f8ff',
                    cursor: 'pointer',
                    transition: 'background 0.2s'
                  }}
                  onMouseEnter={(e) => {
                    if (!notification.is_read) e.currentTarget.style.background = '#e8f4ff';
                  }}
                  onMouseLeave={(e) => {
                    e.currentTarget.style.background = notification.is_read ? 'white' : '#f0f8ff';
                  }}
                >
                  <div style={{
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'flex-start',
                    gap: '8px',
                    flexWrap: 'wrap'
                  }}>
                    <div style={{ flex: 1, minWidth: '0' }}>
                      <div style={{
                        fontWeight: notification.is_read ? '400' : '600',
                        fontSize: '14px',
                        color: '#2c3e50',
                        marginBottom: '4px',
                        wordBreak: 'break-word'
                      }}>
                        {notification.title}
                      </div>
                      <div style={{
                        fontSize: '13px',
                        color: '#666',
                        marginBottom: '4px',
                        wordBreak: 'break-word'
                      }}>
                        {notification.message}
                      </div>
                      {notification.amount && (
                        <div style={{
                          fontSize: '13px',
                          color: '#27ae60',
                          fontWeight: '500',
                          marginBottom: '4px'
                        }}>
                          Amount: ₹{notification.amount?.toFixed(2)}
                        </div>
                      )}
                      {notification.created_by_username && (
                        <div style={{
                          fontSize: '12px',
                          color: '#999'
                        }}>
                          By: {notification.created_by_username}
                        </div>
                      )}
                      <div style={{
                        fontSize: '11px',
                        color: '#bdc3c7',
                        marginTop: '4px'
                      }}>
                        {new Date(notification.created_at).toLocaleString()}
                      </div>
                    </div>
                    <div style={{
                      display: 'flex',
                      gap: '4px',
                      flexShrink: 0
                    }}>
                      {!notification.is_read && (
                        <button
                          onClick={(e) => {
                            e.stopPropagation();
                            handleMarkAsRead(notification.id);
                          }}
                          style={{
                            background: 'none',
                            border: 'none',
                            color: '#3498db',
                            cursor: 'pointer',
                            fontSize: '12px',
                            padding: '4px'
                          }}
                          title="Mark as read"
                        >
                          ✓
                        </button>
                      )}
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          handleDeleteNotification(notification.id);
                        }}
                        style={{
                          background: 'none',
                          border: 'none',
                          color: '#e74c3c',
                          cursor: 'pointer',
                          fontSize: '12px',
                          padding: '4px'
                        }}
                        title="Delete"
                      >
                        ✕
                      </button>
                    </div>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
        </div>
      )}
    </div>
  );
}

export default NotificationBell;

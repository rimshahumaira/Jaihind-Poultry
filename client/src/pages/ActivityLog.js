import React, { useState, useEffect } from 'react';
import { API } from '../App';
import Navigation from '../components/Navigation';
import StatusBar from '../components/StatusBar';

function ActivityLog({ user, onLogout }) {
  const [logs, setLogs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [filters, setFilters] = useState({
    action_type: '',
    user_id: '',
    fromDate: new Date(new Date().setDate(new Date().getDate() - 30)).toISOString().split('T')[0],
    toDate: new Date().toISOString().split('T')[0]
  });
  const [pagination, setPagination] = useState({
    limit: 50,
    offset: 0,
    total: 0
  });

  useEffect(() => {
    fetchActivityLogs();
  }, [filters]);

  const fetchActivityLogs = async () => {
    try {
      setLoading(true);
      const params = {
        ...filters,
        limit: pagination.limit,
        offset: pagination.offset
      };
      const res = await API.get('/activity-log', { params });
      setLogs(res.data.logs);
      setPagination(prev => ({
        ...prev,
        total: res.data.total
      }));
      setError('');
    } catch (err) {
      setError(err.response?.data?.error || 'Failed to load activity log');
    } finally {
      setLoading(false);
    }
  };

  const handleFilterChange = (e) => {
    const { name, value } = e.target;
    setFilters(prev => ({
      ...prev,
      [name]: value
    }));
    setPagination(prev => ({ ...prev, offset: 0 }));
  };

  const handlePrevious = () => {
    if (pagination.offset > 0) {
      setPagination(prev => ({
        ...prev,
        offset: Math.max(0, prev.offset - prev.limit)
      }));
    }
  };

  const handleNext = () => {
    if (pagination.offset + pagination.limit < pagination.total) {
      setPagination(prev => ({
        ...prev,
        offset: prev.offset + prev.limit
      }));
    }
  };

  const getActionBadgeColor = (actionType) => {
    const colors = {
      create: '#27ae60',
      update: '#3498db',
      delete: '#e74c3c'
    };
    return colors[actionType] || '#95a5a6';
  };

  const getEntityIcon = (entityType) => {
    const icons = {
      sale: '💰',
      purchase: '📦',
      expense: '💸',
      collection: '💵'
    };
    return icons[entityType] || '📝';
  };

  return (
    <>
      <StatusBar user={user} onLogout={onLogout} />
      <div className="main-content container">
        {error && <div className="alert alert-error mb-3">{error}</div>}

        <div style={{ marginBottom: '16px' }}>
          <h1 style={{ margin: '0 0 16px 0' }}>📋 Activity Log</h1>

          {/* Filters */}
          <div style={{
            background: 'white',
            padding: '16px',
            borderRadius: '8px',
            boxShadow: '0 2px 4px rgba(0,0,0,0.1)',
            marginBottom: '16px'
          }}>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '12px' }}>
              <div>
                <label style={{ fontSize: '12px', color: '#666', display: 'block', marginBottom: '4px' }}>Action Type</label>
                <select
                  name="action_type"
                  value={filters.action_type}
                  onChange={handleFilterChange}
                  style={{
                    width: '100%',
                    padding: '8px',
                    borderRadius: '4px',
                    border: '1px solid #bdc3c7',
                    fontSize: '13px'
                  }}
                >
                  <option value="">All Actions</option>
                  <option value="create">Create</option>
                  <option value="update">Update</option>
                  <option value="delete">Delete</option>
                </select>
              </div>

              <div>
                <label style={{ fontSize: '12px', color: '#666', display: 'block', marginBottom: '4px' }}>From Date</label>
                <input
                  type="date"
                  name="fromDate"
                  value={filters.fromDate}
                  onChange={handleFilterChange}
                  style={{
                    width: '100%',
                    padding: '8px',
                    borderRadius: '4px',
                    border: '1px solid #bdc3c7',
                    fontSize: '13px'
                  }}
                />
              </div>

              <div>
                <label style={{ fontSize: '12px', color: '#666', display: 'block', marginBottom: '4px' }}>To Date</label>
                <input
                  type="date"
                  name="toDate"
                  value={filters.toDate}
                  onChange={handleFilterChange}
                  style={{
                    width: '100%',
                    padding: '8px',
                    borderRadius: '4px',
                    border: '1px solid #bdc3c7',
                    fontSize: '13px'
                  }}
                />
              </div>
            </div>
          </div>
        </div>

        {/* Activity Log List */}
        {loading ? (
          <div style={{ textAlign: 'center', padding: '40px', color: '#999' }}>
            Loading activity log...
          </div>
        ) : logs.length === 0 ? (
          <div style={{ textAlign: 'center', padding: '40px', color: '#999' }}>
            No activities found
          </div>
        ) : (
          <>
            <div style={{
              background: 'white',
              borderRadius: '8px',
              boxShadow: '0 2px 4px rgba(0,0,0,0.1)',
              overflow: 'hidden'
            }}>
              {logs.map((log, idx) => (
                <div
                  key={log.id}
                  style={{
                    padding: '16px',
                    borderBottom: idx < logs.length - 1 ? '1px solid #eee' : 'none',
                    background: idx % 2 === 0 ? 'white' : '#f9f9f9'
                  }}
                >
                  <div style={{
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'flex-start',
                    gap: '12px',
                    flexWrap: 'wrap'
                  }}>
                    <div style={{ flex: 1, minWidth: '0' }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '8px' }}>
                        <span style={{ fontSize: '20px' }}>
                          {getEntityIcon(log.entity_type)}
                        </span>
                        <span style={{
                          background: getActionBadgeColor(log.action_type),
                          color: 'white',
                          padding: '2px 8px',
                          borderRadius: '4px',
                          fontSize: '11px',
                          fontWeight: '600',
                          textTransform: 'uppercase'
                        }}>
                          {log.action_type}
                        </span>
                        <span style={{
                          background: '#ecf0f1',
                          color: '#2c3e50',
                          padding: '2px 8px',
                          borderRadius: '4px',
                          fontSize: '11px',
                          fontWeight: '600'
                        }}>
                          {log.entity_type.toUpperCase()}
                        </span>
                      </div>

                      <div style={{
                        fontSize: '14px',
                        fontWeight: '500',
                        color: '#2c3e50',
                        marginBottom: '6px'
                      }}>
                        {log.details}
                      </div>

                      <div style={{
                        display: 'grid',
                        gridTemplateColumns: 'repeat(auto-fit, minmax(150px, 1fr))',
                        gap: '12px',
                        fontSize: '12px',
                        color: '#666',
                        marginBottom: '8px'
                      }}>
                        {log.username && (
                          <div>
                            <span style={{ color: '#999' }}>By:</span> {log.username}
                          </div>
                        )}
                        {log.customer_name && (
                          <div>
                            <span style={{ color: '#999' }}>Customer:</span> {log.customer_name}
                          </div>
                        )}
                        {log.amount && (
                          <div>
                            <span style={{ color: '#999' }}>Amount:</span> <strong>₹{log.amount.toFixed(2)}</strong>
                          </div>
                        )}
                        {log.quantity && (
                          <div>
                            <span style={{ color: '#999' }}>Quantity:</span> <strong>{log.quantity.toFixed(2)} kg</strong>
                          </div>
                        )}
                      </div>

                      <div style={{
                        fontSize: '11px',
                        color: '#bdc3c7'
                      }}>
                        {new Date(log.created_at).toLocaleString()}
                      </div>
                    </div>
                  </div>
                </div>
              ))}
            </div>

            {/* Pagination */}
            <div style={{
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              marginTop: '16px',
              padding: '12px 0'
            }}>
              <div style={{ fontSize: '12px', color: '#666' }}>
                Showing {pagination.offset + 1} - {Math.min(pagination.offset + pagination.limit, pagination.total)} of {pagination.total}
              </div>
              <div style={{ display: 'flex', gap: '8px' }}>
                <button
                  onClick={handlePrevious}
                  disabled={pagination.offset === 0}
                  className="btn btn-secondary"
                  style={{
                    opacity: pagination.offset === 0 ? 0.5 : 1,
                    cursor: pagination.offset === 0 ? 'not-allowed' : 'pointer'
                  }}
                >
                  ← Previous
                </button>
                <button
                  onClick={handleNext}
                  disabled={pagination.offset + pagination.limit >= pagination.total}
                  className="btn btn-secondary"
                  style={{
                    opacity: pagination.offset + pagination.limit >= pagination.total ? 0.5 : 1,
                    cursor: pagination.offset + pagination.limit >= pagination.total ? 'not-allowed' : 'pointer'
                  }}
                >
                  Next →
                </button>
              </div>
            </div>
          </>
        )}
      </div>

      <Navigation active="activity-log" user={user} />
    </>
  );
}

export default ActivityLog;

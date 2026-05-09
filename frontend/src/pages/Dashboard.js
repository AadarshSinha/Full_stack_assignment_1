import React, { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import api from '../services/api';

const Dashboard = () => {
  const { user } = useAuth();
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchStats = async () => {
      try {
        const res = await api.get('/dashboard/stats');
        setStats(res.data);
      } catch (err) {
        console.error('Failed to load stats');
      } finally {
        setLoading(false);
      }
    };
    fetchStats();
  }, []);

  if (loading) return <div className="loading">Loading dashboard...</div>;

  return (
    <div className="page-container">
      <h1>Dashboard</h1>
      <p className="welcome-text">Welcome back, {user.name}!</p>

      <div className="stats-grid">
        <div className="stat-card">
          <div className="stat-value">{stats?.summary?.total_expenses || 0}</div>
          <div className="stat-label">Total Expenses</div>
        </div>
        <div className="stat-card stat-pending">
          <div className="stat-value">{stats?.summary?.pending || 0}</div>
          <div className="stat-label">Pending</div>
        </div>
        <div className="stat-card stat-approved">
          <div className="stat-value">{stats?.summary?.approved || 0}</div>
          <div className="stat-label">Approved</div>
        </div>
        <div className="stat-card stat-rejected">
          <div className="stat-value">{stats?.summary?.rejected || 0}</div>
          <div className="stat-label">Rejected</div>
        </div>
        <div className="stat-card stat-amount">
          <div className="stat-value">${Number(stats?.summary?.total_amount || 0).toFixed(2)}</div>
          <div className="stat-label">Total Amount</div>
        </div>
      </div>

      {stats?.by_category?.length > 0 && (
        <div className="section">
          <h2>By Category</h2>
          <div className="table-container">
            <table>
              <thead>
                <tr><th>Category</th><th>Count</th><th>Total Amount</th></tr>
              </thead>
              <tbody>
                {stats.by_category.map((cat, i) => (
                  <tr key={i}>
                    <td>{cat.category}</td>
                    <td>{cat.count}</td>
                    <td>${Number(cat.total).toFixed(2)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {stats?.monthly_trend?.length > 0 && (
        <div className="section">
          <h2>Monthly Trend</h2>
          <div className="table-container">
            <table>
              <thead>
                <tr><th>Month</th><th>Expenses</th><th>Total</th></tr>
              </thead>
              <tbody>
                {stats.monthly_trend.map((m, i) => (
                  <tr key={i}>
                    <td>{m.month}</td>
                    <td>{m.count}</td>
                    <td>${Number(m.total).toFixed(2)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {stats?.top_spenders?.length > 0 && (
        <div className="section">
          <h2>Top Spenders</h2>
          <div className="table-container">
            <table>
              <thead>
                <tr><th>Name</th><th>Expenses</th><th>Total</th></tr>
              </thead>
              <tbody>
                {stats.top_spenders.map((s, i) => (
                  <tr key={i}>
                    <td>{s.name}</td>
                    <td>{s.count}</td>
                    <td>${Number(s.total).toFixed(2)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
};

export default Dashboard;

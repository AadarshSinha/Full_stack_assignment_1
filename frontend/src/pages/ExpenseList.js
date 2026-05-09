import React, { useState, useEffect, useCallback } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import api from '../services/api';

const ExpenseList = () => {
  const { user } = useAuth();
  const [expenses, setExpenses] = useState([]);
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(true);
  const [filters, setFilters] = useState({ status: '', category: '', search: '' });

  const fetchExpenses = useCallback(async () => {
    try {
      const params = {};
      if (filters.status) params.status = filters.status;
      if (filters.category) params.category = filters.category;
      const res = await api.get('/expenses', { params });
      let data = res.data.expenses || res.data;
      if (filters.search) {
        const s = filters.search.toLowerCase();
        data = data.filter(e => e.title.toLowerCase().includes(s) || e.description?.toLowerCase().includes(s));
      }
      setExpenses(data);
    } catch (err) {
      console.error('Failed to load expenses');
    } finally {
      setLoading(false);
    }
  }, [filters]);

  useEffect(() => { fetchExpenses(); }, [fetchExpenses]);

  useEffect(() => {
    const fetchCategories = async () => {
      try {
        const res = await api.get('/categories');
        setCategories(res.data.categories || res.data);
      } catch (err) { /* ignore */ }
    };
    fetchCategories();
  }, []);

  const handleAction = async (id, action) => {
    try {
      await api.put(`/expenses/${id}/${action}`);
      fetchExpenses();
    } catch (err) {
      alert(err.response?.data?.message || `Failed to ${action}`);
    }
  };

  const handleDelete = async (id) => {
    if (!window.confirm('Delete this expense?')) return;
    try {
      await api.delete(`/expenses/${id}`);
      fetchExpenses();
    } catch (err) {
      alert(err.response?.data?.message || 'Failed to delete');
    }
  };

  const statusClass = (status) => {
    const map = { pending: 'badge-pending', approved: 'badge-approved', rejected: 'badge-rejected' };
    return `badge ${map[status] || ''}`;
  };

  if (loading) return <div className="loading">Loading expenses...</div>;

  return (
    <div className="page-container">
      <div className="page-header">
        <h1>Expenses</h1>
        <Link to="/expenses/new" className="btn btn-primary">+ New Expense</Link>
      </div>

      <div className="filters">
        <input type="text" placeholder="Search..." value={filters.search} onChange={(e) => setFilters({ ...filters, search: e.target.value })} />
        <select value={filters.status} onChange={(e) => setFilters({ ...filters, status: e.target.value })}>
          <option value="">All Status</option>
          <option value="pending">Pending</option>
          <option value="approved">Approved</option>
          <option value="rejected">Rejected</option>
        </select>
        <select value={filters.category} onChange={(e) => setFilters({ ...filters, category: e.target.value })}>
          <option value="">All Categories</option>
          {categories.map(c => <option key={c.id} value={c.name}>{c.name}</option>)}
        </select>
      </div>

      {expenses.length === 0 ? (
        <div className="empty-state">No expenses found.</div>
      ) : (
        <div className="table-container">
          <table>
            <thead>
              <tr>
                <th>Title</th>
                <th>Amount</th>
                <th>Category</th>
                <th>Date</th>
                <th>Status</th>
                {(user.role === 'manager' || user.role === 'admin') && <th>Submitted By</th>}
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {expenses.map(exp => (
                <tr key={exp.id}>
                  <td>{exp.title}</td>
                  <td>{exp.currency} {Number(exp.amount).toFixed(2)}</td>
                  <td>{exp.category_name || exp.category}</td>
                  <td>{exp.expense_date}</td>
                  <td><span className={statusClass(exp.status)}>{exp.status}</span></td>
                  {(user.role === 'manager' || user.role === 'admin') && <td>{exp.user_name || '-'}</td>}
                  <td className="actions">
                    {exp.status === 'pending' && (user.role === 'manager' || user.role === 'admin') && (
                      <>
                        <button className="btn btn-sm btn-approve" onClick={() => handleAction(exp.id, 'approve')}>Approve</button>
                        <button className="btn btn-sm btn-reject" onClick={() => handleAction(exp.id, 'reject')}>Reject</button>
                      </>
                    )}
                    {(exp.user_id === user.id && exp.status === 'pending') && (
                      <>
                        <Link to={`/expenses/${exp.id}/edit`} className="btn btn-sm btn-edit">Edit</Link>
                        <button className="btn btn-sm btn-delete" onClick={() => handleDelete(exp.id)}>Delete</button>
                      </>
                    )}
                    {user.role === 'admin' && exp.user_id !== user.id && (
                      <button className="btn btn-sm btn-delete" onClick={() => handleDelete(exp.id)}>Delete</button>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
};

export default ExpenseList;

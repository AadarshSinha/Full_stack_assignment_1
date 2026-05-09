import React, { useState, useEffect } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import api from '../services/api';

const ExpenseForm = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const isEdit = Boolean(id);
  const [categories, setCategories] = useState([]);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const [form, setForm] = useState({
    title: '', amount: '', currency: 'USD', category_id: '',
    expense_date: new Date().toISOString().split('T')[0], description: '', receipt_url: ''
  });

  useEffect(() => {
    const fetchCategories = async () => {
      try {
        const res = await api.get('/categories');
        const cats = res.data.categories || res.data;
        setCategories(cats);
        if (!isEdit && cats.length > 0) {
          setForm(f => ({ ...f, category_id: cats[0].id }));
        }
      } catch (err) { /* ignore */ }
    };
    fetchCategories();
  }, [isEdit]);

  useEffect(() => {
    if (!isEdit) return;
    const fetchExpense = async () => {
      try {
        const res = await api.get(`/expenses/${id}`);
        const e = res.data;
        setForm({
          title: e.title, amount: e.amount, currency: e.currency,
          category_id: e.category_id, expense_date: e.expense_date,
          description: e.description || '', receipt_url: e.receipt_url || ''
        });
      } catch (err) {
        setError('Failed to load expense');
      }
    };
    fetchExpense();
  }, [id, isEdit]);

  const handleChange = (e) => setForm({ ...form, [e.target.name]: e.target.value });

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      const payload = { ...form, amount: parseFloat(form.amount), category_id: parseInt(form.category_id) };
      if (isEdit) {
        await api.put(`/expenses/${id}`, payload);
      } else {
        await api.post('/expenses', payload);
      }
      navigate('/expenses');
    } catch (err) {
      setError(err.response?.data?.errors?.[0]?.msg || err.response?.data?.message || 'Failed to save');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="page-container">
      <h1>{isEdit ? 'Edit Expense' : 'New Expense'}</h1>
      {error && <div className="alert alert-error">{error}</div>}
      <form onSubmit={handleSubmit} className="expense-form">
        <div className="form-row">
          <div className="form-group">
            <label>Title *</label>
            <input type="text" name="title" value={form.title} onChange={handleChange} required placeholder="e.g., Team lunch" />
          </div>
          <div className="form-group">
            <label>Amount *</label>
            <input type="number" name="amount" value={form.amount} onChange={handleChange} required min="0.01" step="0.01" placeholder="0.00" />
          </div>
        </div>
        <div className="form-row">
          <div className="form-group">
            <label>Currency</label>
            <select name="currency" value={form.currency} onChange={handleChange}>
              <option value="USD">USD</option>
              <option value="EUR">EUR</option>
              <option value="GBP">GBP</option>
              <option value="INR">INR</option>
              <option value="JPY">JPY</option>
              <option value="CAD">CAD</option>
            </select>
          </div>
          <div className="form-group">
            <label>Category *</label>
            <select name="category_id" value={form.category_id} onChange={handleChange} required>
              {categories.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
            </select>
          </div>
        </div>
        <div className="form-row">
          <div className="form-group">
            <label>Date *</label>
            <input type="date" name="expense_date" value={form.expense_date} onChange={handleChange} required />
          </div>
          <div className="form-group">
            <label>Receipt URL</label>
            <input type="url" name="receipt_url" value={form.receipt_url} onChange={handleChange} placeholder="https://..." />
          </div>
        </div>
        <div className="form-group">
          <label>Description</label>
          <textarea name="description" value={form.description} onChange={handleChange} rows={3} placeholder="Additional details..." />
        </div>
        <div className="form-actions">
          <button type="submit" className="btn btn-primary" disabled={loading}>
            {loading ? 'Saving...' : (isEdit ? 'Update Expense' : 'Submit Expense')}
          </button>
          <button type="button" className="btn btn-secondary" onClick={() => navigate('/expenses')}>Cancel</button>
        </div>
      </form>
    </div>
  );
};

export default ExpenseForm;

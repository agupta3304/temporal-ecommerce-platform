import React, { useState } from 'react';
import { Button, Form, Alert } from 'react-bootstrap';
import { Link, useNavigate } from 'react-router-dom';
import { createCategory } from '../services/CategoryService';
import { getApiErrorMessage } from '../services/api';
export default function CreateCategory() {
  const navigate = useNavigate();
  const [form, setForm] = useState({ categoryName: '', categoryDesc: '' });
  const [error, setError] = useState(''); const [saving, setSaving] = useState(false);
  const change = (e) => setForm({ ...form, [e.target.name]: e.target.value });
  const submit = async (e) => { e.preventDefault(); setSaving(true); setError(''); try { await createCategory(form); navigate('/admin/category'); } catch (err) { setError(getApiErrorMessage(err)); } finally { setSaving(false); } };
  return <div className="container py-4" style={{ maxWidth: 640 }}><h2>New Category</h2>{error && <Alert variant="danger">{error}</Alert>}<Form onSubmit={submit}>
    <Form.Group className="mb-3"><Form.Label>Category name</Form.Label><Form.Control name="categoryName" value={form.categoryName} maxLength={50} onChange={change} required /></Form.Group>
    <Form.Group className="mb-3"><Form.Label>Description</Form.Label><Form.Control name="categoryDesc" value={form.categoryDesc} maxLength={50} onChange={change} required /></Form.Group>
    <Button type="submit" disabled={saving}>{saving ? 'Saving...' : 'Save category'}</Button> <Link className="btn btn-secondary ms-2" to="/admin/category">Cancel</Link>
  </Form></div>;
}

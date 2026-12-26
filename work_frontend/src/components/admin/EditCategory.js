import React, { useEffect, useState } from 'react';
import { Button, Form, Alert } from 'react-bootstrap';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { getCategoryById, updateCategory } from '../services/CategoryService';
import { getApiErrorMessage } from '../services/api';
export default function EditCategory() {
  const { id } = useParams(); const navigate = useNavigate();
  const [form, setForm] = useState({ categoryName: '', categoryDesc: '' });
  const [error, setError] = useState(''); const [saving, setSaving] = useState(false);
  useEffect(() => { getCategoryById(id).then(r => setForm(r.data)).catch(e => setError(getApiErrorMessage(e))); }, [id]);
  const change = e => setForm({ ...form, [e.target.name]: e.target.value });
  const submit = async e => { e.preventDefault(); setSaving(true); setError(''); try { await updateCategory(id, { categoryName: form.categoryName, categoryDesc: form.categoryDesc }); navigate('/admin/category'); } catch (e2) { setError(getApiErrorMessage(e2)); } finally { setSaving(false); } };
  return <div className="container py-4" style={{ maxWidth: 640 }}><h2>Edit Category</h2>{error && <Alert variant="danger">{error}</Alert>}<Form onSubmit={submit}>
    <Form.Group className="mb-3"><Form.Label>Category name</Form.Label><Form.Control name="categoryName" value={form.categoryName || ''} maxLength={50} onChange={change} required /></Form.Group>
    <Form.Group className="mb-3"><Form.Label>Description</Form.Label><Form.Control name="categoryDesc" value={form.categoryDesc || ''} maxLength={50} onChange={change} required /></Form.Group>
    <Button type="submit" disabled={saving}>{saving ? 'Saving...' : 'Update category'}</Button> <Link className="btn btn-secondary ms-2" to="/admin/category">Cancel</Link>
  </Form></div>;
}

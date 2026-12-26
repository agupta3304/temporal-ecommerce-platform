import React, { useEffect, useState } from 'react';
import { Button, Form, Alert } from 'react-bootstrap';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { getItemById, updateItem } from '../services/ProductService';
import { getCategories } from '../services/CategoryService';
import { getApiErrorMessage } from '../services/api';
export default function EditProduct() {
  const { id } = useParams(); const navigate = useNavigate();
  const [categories, setCategories] = useState([]); const [form, setForm] = useState({ itemName: '', itemPrice: '', categoryId: '' });
  const [error, setError] = useState(''); const [saving, setSaving] = useState(false);
  useEffect(() => { Promise.all([getCategories(), getItemById(id)]).then(([cats, item]) => { setCategories(cats.data || []); setForm({ itemName: item.data.itemName || '', itemPrice: item.data.itemPrice || '', categoryId: item.data.category?.categoryId || '' }); }).catch(e => setError(getApiErrorMessage(e))); }, [id]);
  const change = e => setForm({ ...form, [e.target.name]: e.target.value });
  const submit = async e => { e.preventDefault(); setSaving(true); setError(''); try { await updateItem(id, { itemName: form.itemName.trim(), itemPrice: Number(form.itemPrice), category: { categoryId: Number(form.categoryId) } }); navigate('/admin/product'); } catch (e2) { setError(getApiErrorMessage(e2)); } finally { setSaving(false); } };
  return <div className="container py-4" style={{ maxWidth: 640 }}><h2>Edit Product</h2>{error && <Alert variant="danger">{error}</Alert>}<Form onSubmit={submit}>
    <Form.Group className="mb-3"><Form.Label>Category</Form.Label><Form.Select name="categoryId" value={form.categoryId} onChange={change} required><option value="">Choose category</option>{categories.map(c => <option key={c.categoryId} value={c.categoryId}>{c.categoryName}</option>)}</Form.Select></Form.Group>
    <Form.Group className="mb-3"><Form.Label>Product name</Form.Label><Form.Control name="itemName" value={form.itemName} maxLength={150} onChange={change} required /></Form.Group>
    <Form.Group className="mb-3"><Form.Label>Price (₹)</Form.Label><Form.Control name="itemPrice" type="number" min="0.01" step="0.01" value={form.itemPrice} onChange={change} required /></Form.Group>
    <Button type="submit" disabled={saving}>{saving ? 'Saving...' : 'Update product'}</Button> <Link className="btn btn-secondary ms-2" to="/admin/product">Cancel</Link>
  </Form></div>;
}

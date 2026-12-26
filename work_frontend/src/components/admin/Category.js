import React, { useCallback, useEffect, useState } from 'react';
import { Button, Table, Alert } from 'react-bootstrap';
import { Link } from 'react-router-dom';
import { getCategories, deleteCategory } from '../services/CategoryService';
import { getApiErrorMessage } from '../services/api';

export default function Category() {
  const [categories, setCategories] = useState([]);
  const [error, setError] = useState('');
  const load = useCallback(async () => { try { setError(''); const res = await getCategories(); setCategories(res.data || []); } catch (e) { setError(getApiErrorMessage(e)); } }, []);
  useEffect(() => { load(); }, [load]);
  const remove = async (id) => { if (!window.confirm('Delete this category?')) return; try { await deleteCategory(id); await load(); } catch (e) { setError(getApiErrorMessage(e, 'Unable to delete category. Products may still use it.')); } };
  return <section className="container py-4"><h2>Categories</h2>{error && <Alert variant="danger">{error}</Alert>}
    <div className="d-flex justify-content-end mb-3"><Link className="btn btn-primary" to="/admin/category/create">Add category</Link></div>
    <Table striped bordered hover responsive><thead><tr><th>Name</th><th>Description</th><th>Actions</th></tr></thead><tbody>
      {categories.map((c) => <tr key={c.categoryId}><td>{c.categoryName}</td><td>{c.categoryDesc}</td><td className="text-nowrap"><Link className="btn btn-sm btn-outline-primary me-2" to={`/admin/category/edit/${c.categoryId}`}>Edit</Link><Button size="sm" variant="outline-danger" onClick={() => remove(c.categoryId)}>Delete</Button></td></tr>)}
      {categories.length === 0 && <tr><td colSpan="3" className="text-center">No categories found.</td></tr>}
    </tbody></Table></section>;
}

import React, { useCallback, useEffect, useState } from 'react';
import { Button, Table, Alert } from 'react-bootstrap';
import { Link } from 'react-router-dom';
import { deleteItem, getItems } from '../services/ProductService';
import { getApiErrorMessage } from '../services/api';
export default function Home() {
  const [products, setProducts] = useState([]); const [error, setError] = useState('');
  const load = useCallback(async () => { try { setError(''); const res = await getItems(); setProducts(res.data || []); } catch (e) { setError(getApiErrorMessage(e)); } }, []);
  useEffect(() => { load(); }, [load]);
  const remove = async (id) => { if (!window.confirm('Delete this product?')) return; try { await deleteItem(id); await load(); } catch (e) { setError(getApiErrorMessage(e, 'Unable to delete product.')); } };
  return <section className="container py-4"><h2>Products</h2>{error && <Alert variant="danger">{error}</Alert>}<div className="d-flex justify-content-end mb-3"><Link className="btn btn-primary" to="/admin/product/create">Add product</Link></div>
    <Table striped bordered hover responsive><thead><tr><th>Category</th><th>Product</th><th>Price</th><th>Actions</th></tr></thead><tbody>
      {products.map(p => <tr key={p.itemId}><td>{p.category?.categoryName || '—'}</td><td>{p.itemName}</td><td>₹{Number(p.itemPrice).toFixed(2)}</td><td className="text-nowrap"><Link className="btn btn-sm btn-outline-primary me-2" to={`/admin/product/edit/${p.itemId}`}>Edit</Link><Button size="sm" variant="outline-danger" onClick={() => remove(p.itemId)}>Delete</Button></td></tr>)}
      {products.length === 0 && <tr><td colSpan="4" className="text-center">No products found.</td></tr>}
    </tbody></Table></section>;
}

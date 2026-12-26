import React, { useEffect, useState } from 'react';
import { Alert, Table } from 'react-bootstrap';
import { Link } from 'react-router-dom';
import { getOrders, cancelOrder } from './services/ItemOrdersService';
import { getApiErrorMessage } from './services/api';

export default function MyOrders() {
  const [orders, setOrders] = useState(null);
  const [error, setError] = useState('');
  useEffect(() => {
    getOrders().then((r) => setOrders(r.data || [])).catch((e) => setError(
      [401, 403].includes(e.response?.status) ? 'Please sign in to see your orders.' : getApiErrorMessage(e)));
  }, []);
  const cancel = async (id) => {
    if (!window.confirm(`Cancel order #${id}?`)) return;
    try {
      const { data } = await cancelOrder(id);
      setOrders((list) => list.map((o) => (o.orderId === id ? data : o)));
    } catch (e) { setError(getApiErrorMessage(e, 'Could not cancel the order.')); }
  };
  if (error) return <div className="container"><Alert variant="danger">{error} <Link to="/login">Sign in</Link></Alert></div>;
  if (!orders) return <p>Loading orders...</p>;
  return <div className="container py-4"><h2>My orders</h2>
    <Table striped bordered responsive><thead><tr><th>Order</th><th>Created</th><th>Total</th><th>Status</th></tr></thead><tbody>
      {orders.map((o) => <tr key={o.orderId}><td><Link to={`/orders/${o.orderId}`}>#{o.orderId}</Link></td>
        <td>{o.createdAt ? new Date(o.createdAt).toLocaleString() : '-'}</td><td>₹{Number(o.totalAmount).toFixed(2)}</td>
        <td>{o.status === 'CREATED' ? <>Not paid <button className="btn btn-sm btn-outline-danger ms-2" onClick={() => cancel(o.orderId)}>Cancel</button></> : o.status}</td></tr>)}
      {!orders.length && <tr><td colSpan="4">No orders yet.</td></tr>}
    </tbody></Table></div>;
}

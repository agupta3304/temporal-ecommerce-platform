import React, { useEffect, useState } from 'react';
import { Table, Alert } from 'react-bootstrap';
import { getAdminOrders } from '../services/ItemOrdersService';
import { getApiErrorMessage } from '../services/api';
export default function Orders() {
  const [orders, setOrders] = useState([]); const [error, setError] = useState('');
  useEffect(() => { getAdminOrders().then(r => setOrders(r.data || [])).catch(e => setError(getApiErrorMessage(e))); }, []);
  return <div className="container py-4"><h2>Orders</h2>{error && <Alert variant="danger">{error}</Alert>}
    <Table striped bordered hover responsive><thead><tr><th>Order ID</th><th>Created</th><th>Razorpay order</th><th>Total</th><th>Status</th></tr></thead><tbody>
      {orders.map(o => <tr key={o.orderId}><td>{o.orderId}</td><td>{o.createdAt ? new Date(o.createdAt).toLocaleString() : '—'}</td><td>{o.razorpayOrderId || '—'}</td><td>₹{Number(o.totalAmount || 0).toFixed(2)}</td><td>{o.status}</td></tr>)}
      {orders.length === 0 && <tr><td colSpan="5" className="text-center">No orders found.</td></tr>}
    </tbody></Table></div>;
}

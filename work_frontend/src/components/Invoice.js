import React, { useEffect, useState } from 'react';
import { Alert, Table } from 'react-bootstrap';
import { getOrdersById } from './services/ItemOrdersService';
import { getOrdersDetailsForOrder } from './services/ItemOrdersDetailsService';
import { getApiErrorMessage } from './services/api';
export default function Invoice({ orderId }) {
  const [order, setOrder] = useState(null); const [lines, setLines] = useState([]); const [error, setError] = useState('');
  useEffect(() => { Promise.all([getOrdersById(orderId), getOrdersDetailsForOrder(orderId)]).then(([o, d]) => { setOrder(o.data); setLines(d.data || []); }).catch(e => setError(getApiErrorMessage(e))); }, [orderId]);
  if (error) return <Alert variant="danger" className="mx-auto" style={{ maxWidth: 800 }}>{error}</Alert>;
  if (!order) return <p className="text-center">Loading invoice...</p>;
  return <div className="container my-4 p-4 border rounded" style={{ maxWidth: 900 }}><h2 className="text-center mb-3">Order invoice</h2><div className="row mb-3"><div className="col"><strong>Order:</strong> #{order.orderId}</div><div className="col"><strong>Date:</strong> {order.createdAt ? new Date(order.createdAt).toLocaleString() : '—'}</div><div className="col"><strong>Status:</strong> {order.status}</div></div>
    <Table bordered responsive><thead><tr><th>Product</th><th>Category</th><th>Unit price</th><th>Quantity</th><th>Subtotal</th></tr></thead><tbody>{lines.map(line => <tr key={line.orderLineId}><td>{line.productName}</td><td>{line.categoryName || '—'}</td><td>₹{Number(line.unitPrice).toFixed(2)}</td><td>{line.quantity}</td><td>₹{Number(line.lineTotal).toFixed(2)}</td></tr>)}{!lines.length && <tr><td colSpan="5" className="text-center">No line items returned.</td></tr>}</tbody></Table>
    <div className="text-end fs-5"><strong>Total: ₹{Number(order.totalAmount).toFixed(2)}</strong></div><p className="text-center mt-4 mb-0">Thank you for shopping with us!</p></div>;
}

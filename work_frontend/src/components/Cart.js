import React, { useState } from 'react';
import { Alert, Button, ListGroup } from 'react-bootstrap';
import { useNavigate } from 'react-router-dom';
import { createOrders1, paymentConfirm } from './services/PaymentService';
import CartItem from './CartItem';
import { getApiErrorMessage } from './services/api';
import { loadPending, savePending, clearPending } from './cartStorage';

const loadCheckoutScript = () => new Promise((resolve) => {
  if (window.Razorpay) return resolve(true);
  const script = document.createElement('script');
  script.src = 'https://checkout.razorpay.com/v1/checkout.js';
  script.onload = () => resolve(true); script.onerror = () => resolve(false);
  document.body.appendChild(script);
});

export default function Cart({ cartItems1, removeFromCart, updateQuantity, clearCart }) {
  const navigate = useNavigate(); const [error, setError] = useState(''); const [busy, setBusy] = useState(false);
  const currentUser = (() => { try { return JSON.parse(localStorage.getItem('user') || 'null'); } catch { return null; } })();
  const [pending, setPending] = useState(() => loadPending(currentUser?.id));
  const verify = async (record) => {
    setBusy(true); setError('');
    try {
      await paymentConfirm(record.payload);
      clearPending(); setPending(null); clearCart(); navigate(`/payment-success/${record.orderId}`);
    } catch (e) {
      setPending(record);
      setError(`${getApiErrorMessage(e, 'Payment verification failed.')} Do not pay again. Use "Retry verification" or contact support with payment ID ${record.payload.razorpayPaymentId}.`);
    } finally { setBusy(false); }
  };
  const discard = () => {
    if (window.confirm('Only dismiss this if support has confirmed the payment status. Continue?')) { clearPending(); setPending(null); setError(''); }
  };
  const total = cartItems1.reduce((sum, item) => sum + Number(item.itemPrice || 0) * item.quantity, 0);
  const checkout = async () => {
    if (!localStorage.getItem('token')) { navigate('/login'); return; }
    if (!cartItems1.length || pending) return;
    setBusy(true); setError('');
    try {
      const loaded = await loadCheckoutScript();
      if (!loaded) throw new Error('Could not load the payment checkout. Please check your internet connection.');
      const orderResponse = await createOrders1({ items: cartItems1.map(item => ({ itemId: item.itemId, quantity: item.quantity })) });
      const order = orderResponse.data;
      const checkoutOptions = {
        key: order.razorpayKeyId,
        amount: Math.round(Number(order.amount) * 100),
        currency: order.currency || 'INR',
        name: 'Online Shopping', description: 'Shopping cart payment', order_id: order.razorpayOrderId,
        prefill: { name: `${currentUser?.firstName || ''} ${currentUser?.lastName || ''}`.trim(), email: currentUser?.email || '' },
        handler: async (result) => {
          const record = { userId: currentUser?.id, orderId: order.orderId, payload: {
            razorpayOrderId: result.razorpay_order_id,
            razorpayPaymentId: result.razorpay_payment_id,
            razorpaySignature: result.razorpay_signature,
          } };
          savePending(record);
          await verify(record);
        },
        modal: { ondismiss: () => setBusy(false) },
        theme: { color: '#2456a6' }
      };
      const razorpay = new window.Razorpay(checkoutOptions);
      razorpay.on('payment.failed', response => { setBusy(false); setError(response.error?.description || 'Payment failed. Please retry.'); });
      razorpay.open();
    } catch (e) { setError(getApiErrorMessage(e)); setBusy(false); }
  };
  return <div className="container py-4"><h2>Your cart</h2>{error && <Alert variant="danger">{error}</Alert>}
    {pending && <Alert variant="warning">A payment for order #{pending.orderId} is waiting for verification.{' '}
      <Button size="sm" disabled={busy} onClick={() => verify(pending)}>Retry verification</Button>{' '}
      <Button size="sm" variant="link" disabled={busy} onClick={discard}>Dismiss</Button></Alert>}
    <ListGroup className="mb-3">{cartItems1.length ? cartItems1.map(item => <CartItem key={item.itemId} item={item} removeFromCart={removeFromCart} updateQuantity={updateQuantity} />) : <ListGroup.Item>Your cart is empty.</ListGroup.Item>}</ListGroup>
    <h4>Total: ₹{total.toFixed(2)}</h4><Button variant="primary" disabled={!cartItems1.length || busy || Boolean(pending)} onClick={checkout}>{busy ? 'Preparing checkout...' : 'Pay with Razorpay'}</Button>
  </div>;
}

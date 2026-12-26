// Limits match the API: OrderLineRequest (quantity 1-99) and OrderRequestDTO (50 lines).
export const MAX_QTY = 99;
export const MAX_LINES = 50;

const read = (key, fallback) => {
  try { return JSON.parse(localStorage.getItem(key)) ?? fallback; }
  catch { return fallback; }
};

export const loadCart = () => {
  const cart = read('cartItems', []);
  return Array.isArray(cart) ? cart : [];
};
export const saveCart = (cart) => localStorage.setItem('cartItems', JSON.stringify(cart));

export const refreshCart = (cart, products) => cart.flatMap((line) => {
  const product = products.find((p) => p.itemId === line.itemId);
  return product ? [{ ...product, quantity: line.quantity }] : [];
});

export const loadPending = (userId) => {
  const record = read('pendingPayment', null);
  return record && record.userId === userId ? record : null;
};
export const savePending = (record) => localStorage.setItem('pendingPayment', JSON.stringify(record));
export const clearPending = () => localStorage.removeItem('pendingPayment');

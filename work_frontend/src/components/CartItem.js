import React from 'react';
import { ListGroup, Button, InputGroup, FormControl } from 'react-bootstrap';

const CartItem = ({ item, removeFromCart, updateQuantity }) => {
  return (
   <div>
   
   
    <ListGroup.Item>
      <div className="d-flex justify-content-between align-items-center">
        <div>
          <strong>{item.itemName}</strong> - Rs{item.itemPrice} x {item.quantity}
        </div>
        <div>
          <InputGroup>
            <FormControl
              type="number"
              min="1"
              max="99"
              value={item.quantity}
              onChange={(e) => updateQuantity(item.itemId, Math.min(99, Math.max(1, Number.parseInt(e.target.value || '1', 10) || 1)))}
              style={{ width: '60px' }}
            />
          </InputGroup>
        </div>
        <Button
          variant="danger"
          size="sm"
          onClick={() => removeFromCart(item.itemId)}
        >
          Remove
        </Button>
      </div>
    </ListGroup.Item>
    </div>
  );
};

export default CartItem;

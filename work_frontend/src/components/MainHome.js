import React, { useState, useEffect } from 'react';
import { Alert } from 'react-bootstrap';
import { getHomeItems } from './services/ProductService';
const Home = ({ addToCart }) => {
  const [productsBySell, setProductsBySell] = useState([]);
  const [error, setError] = useState('');

  useEffect(() => {
    getHomeItems().then(response => setProductsBySell(response.data || [])).catch(error => { console.error('Error fetching products:', error); setError('Could not load products. Check that the API is running.'); });

  }, []);


  return (
    <div>

      {/* <Header></Header>  */}
      {/* <Menu/> */}
      {error && <Alert variant="danger" className="container mt-3">{error}</Alert>}
      <div className='row'>
        <div className='col-md-1'></div>
        <div className='col-md-10'>



          <h2 className='mb-2 mt-4'>Best Sellers</h2>
          <div className='row'>
            {productsBySell.map((item) => (
              <div key={item.itemId} className='col-xl-4 col-lg-6 col-md-6 col-sm-12'>
                <div className='product-img d-flex align-items-center justify-content-center bg-light border rounded' style={{ height: '160px' }}><span className='text-muted'>Product</span></div>
                <div className='py-2 flex flex-col gap-1'>
                  <h2 className='cursor-pointer'>{item.itemName}</h2>
                  <h2 className='text-center'>
                    ₹ <span className='text-red-500'>{item.itemPrice}</span>
                  </h2>
                </div>
                <button className='btn btn-primary' onClick={() => addToCart(item)}>Add to cart</button>
              </div>
            ))}
          </div>
        </div>
        <div className='col-md-1'></div>
      </div>
    </div>

  );
};

export default Home;

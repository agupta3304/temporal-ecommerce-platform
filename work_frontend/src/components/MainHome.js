import React, { useState, useEffect } from 'react';
import { Alert } from 'react-bootstrap';
import { getHomeItems, getItemImages, getProductImageUrl } from './services/ProductService';

const Home = ({ addToCart }) => {
  const [productsBySell, setProductsBySell] = useState([]);
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;
    const loadProducts = async () => {
      try {
        const response = await getHomeItems();
        const items = response.data || [];
        const productsWithImages = await Promise.all(items.map(async item => {
          try {
            const imagesResponse = await getItemImages(item.itemId);
            const primaryImage = (imagesResponse.data || []).find(image => image.primaryImage)
              || (imagesResponse.data || [])[0];
            return { ...item, primaryImageUrl: getProductImageUrl(primaryImage) };
          } catch {
            return { ...item, primaryImageUrl: '' };
          }
        }));
        if (active) setProductsBySell(productsWithImages);
      } catch (loadError) {
        console.error('Error fetching products:', loadError);
        if (active) setError('Could not load products. Check that the API is running.');
      }
    };
    loadProducts();
    return () => { active = false; };
  }, []);

  return (
    <div>
      {error && <Alert variant="danger" className="container mt-3">{error}</Alert>}
      <div className="row">
        <div className="col-md-1"></div>
        <div className="col-md-10">
          <h2 className="mb-2 mt-4">Best Sellers</h2>
          <div className="row">
            {productsBySell.map(item => (
              <div key={item.itemId} className="col-xl-4 col-lg-6 col-md-6 col-sm-12">
                <div className="product-img d-flex align-items-center justify-content-center bg-light border rounded" style={{ height: '160px', overflow: 'hidden' }}>
                  {item.primaryImageUrl
                    ? <img src={item.primaryImageUrl} alt={item.itemName} style={{ width: '100%', height: '100%', objectFit: 'contain' }} />
                    : <span className="text-muted">Product</span>}
                </div>
                <div className="py-2 flex flex-col gap-1">
                  <h2 className="cursor-pointer">{item.itemName}</h2>
                  <h2 className="text-center">₹ <span className="text-red-500">{item.itemPrice}</span></h2>
                </div>
                <button className="btn btn-primary" onClick={() => addToCart(item)}>Add to cart</button>
              </div>
            ))}
          </div>
        </div>
        <div className="col-md-1"></div>
      </div>
    </div>
  );
};

export default Home;

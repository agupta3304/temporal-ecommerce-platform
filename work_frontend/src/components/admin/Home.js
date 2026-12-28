
import React, { useCallback, useEffect, useState } from 'react';
import { Button, Table, Alert } from 'react-bootstrap';
import { Link } from 'react-router-dom';

import {
  deleteItem,
  getItems,
  getItemImages,
  uploadItemImage,
  deleteItemImage,
  setPrimaryItemImage,
  getProductImageUrl
} from '../services/ProductService';

import { getApiErrorMessage } from '../services/api';

export default function Home() {
  const [products, setProducts] = useState([]);
  const [error, setError] = useState('');

  // Image management states
  const [activeProductId, setActiveProductId] = useState(null);
  const [images, setImages] = useState([]);
  const [imageLoading, setImageLoading] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [imageError, setImageError] = useState('');

  const load = useCallback(async () => {
    try {
      setError('');
      const res = await getItems();
      setProducts(res.data || []);
    } catch (e) {
      setError(getApiErrorMessage(e));
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  // Existing product deletion
  const remove = async (id) => {
    if (!window.confirm('Delete this product?')) return;

    try {
      await deleteItem(id);
      if (activeProductId === id) {
        setActiveProductId(null);
        setImages([]);
      }
      await load();
    } catch (e) {
      setError(getApiErrorMessage(e, 'Unable to delete product.'));
    }
  };

  // Load images belonging to a product
  const loadImages = async (productId) => {
    try {
      setImageLoading(true);
      setImageError('');

      const res = await getItemImages(productId);
      setImages(res.data || []);
    } catch (e) {
      setImageError(
        getApiErrorMessage(e, 'Unable to load product images.')
      );
    } finally {
      setImageLoading(false);
    }
  };

  // Open or close image manager
  const manageImages = async (productId) => {
    if (activeProductId === productId) {
      setActiveProductId(null);
      setImages([]);
      setImageError('');
      return;
    }

    setActiveProductId(productId);
    setImages([]);
    await loadImages(productId);
  };

  // Upload an image
  const handleUpload = async (event, productId) => {
    const file = event.target.files?.[0];

    if (!file) return;

    try {
      setUploading(true);
      setImageError('');

      await uploadItemImage(productId, file);

      await loadImages(productId);
    } catch (e) {
      setImageError(
        getApiErrorMessage(e, 'Unable to upload image.')
      );
    } finally {
      setUploading(false);
      event.target.value = '';
    }
  };

  // Set primary image
  const handleSetPrimary = async (imageId, productId) => {
    try {
      setImageError('');

      await setPrimaryItemImage(imageId);

      await loadImages(productId);
    } catch (e) {
      setImageError(
        getApiErrorMessage(e, 'Unable to set primary image.')
      );
    }
  };

  // Delete an image
  const handleDeleteImage = async (imageId, productId) => {
    if (!window.confirm('Delete this product image?')) return;

    try {
      setImageError('');

      await deleteItemImage(imageId);

      await loadImages(productId);
    } catch (e) {
      setImageError(
        getApiErrorMessage(e, 'Unable to delete image.')
      );
    }
  };

  return (
    <section className="container py-4">

      <h2>Products</h2>

      {error && (
        <Alert variant="danger">{error}</Alert>
      )}

      <div className="d-flex justify-content-end mb-3">
        <Link
          className="btn btn-primary"
          to="/admin/product/create"
        >
          Add product
        </Link>
      </div>

      <Table striped bordered hover responsive>
        <thead>
          <tr>
            <th>Category</th>
            <th>Product</th>
            <th>Price</th>
            <th>Actions</th>
          </tr>
        </thead>

        <tbody>
          {products.map((p) => (
            <React.Fragment key={p.itemId}>

              <tr>
                <td>
                  {p.category?.categoryName || '—'}
                </td>

                <td>{p.itemName}</td>

                <td>
                  ₹{Number(p.itemPrice).toFixed(2)}
                </td>

                <td className="text-nowrap">

                  <Button
                    size="sm"
                    variant="outline-success"
                    className="me-2"
                    onClick={() => manageImages(p.itemId)}
                  >
                    {activeProductId === p.itemId
                      ? 'Close Images'
                      : 'Manage Images'}
                  </Button>

                  <Link
                    className="btn btn-sm btn-outline-primary me-2"
                    to={`/admin/product/edit/${p.itemId}`}
                  >
                    Edit
                  </Link>

                  <Button
                    size="sm"
                    variant="outline-danger"
                    onClick={() => remove(p.itemId)}
                  >
                    Delete
                  </Button>

                </td>
              </tr>

              {activeProductId === p.itemId && (
                <tr>
                  <td colSpan="4">

                    <div className="p-3 bg-light rounded">

                      <h5>
                        Manage Images: {p.itemName}
                      </h5>

                      <p className="text-muted">
                        Upload JPEG, PNG, GIF or WebP.
                        Maximum file size: 5 MB.
                      </p>

                      {imageError && (
                        <Alert variant="danger">
                          {imageError}
                        </Alert>
                      )}

                      <div className="mb-3">
                        <label className="form-label fw-bold">
                          Upload Product Image
                        </label>

                        <input
                          type="file"
                          className="form-control"
                          accept="image/jpeg,image/png,image/gif,image/webp"
                          disabled={uploading}
                          onChange={(e) =>
                            handleUpload(e, p.itemId)
                          }
                        />

                        {uploading && (
                          <div className="text-primary mt-2">
                            Uploading image...
                          </div>
                        )}
                      </div>

                      <hr />

                      <h6>Uploaded Images</h6>

                      {imageLoading ? (
                        <p>Loading images...</p>
                      ) : images.length === 0 ? (
                        <p className="text-muted">
                          No images uploaded for this product.
                        </p>
                      ) : (

                        <div className="d-flex flex-wrap gap-3">

                          {images.map((image) => (
                            <div
                              key={image.imageId}
                              className="border rounded bg-white p-2"
                              style={{ width: '190px' }}
                            >

                              <img
                                src={getProductImageUrl(image)}
                                alt={image.imageName}
                                style={{
                                  width: '100%',
                                  height: '140px',
                                  objectFit: 'contain'
                                }}
                              />

                              <div className="small text-break mt-2">
                                {image.imageName}
                              </div>

                              {image.primaryImage && (
                                <Alert
                                  variant="success"
                                  className="py-1 px-2 mt-2 mb-2"
                                >
                                  Primary Image
                                </Alert>
                              )}

                              {!image.primaryImage && (
                                <Button
                                  size="sm"
                                  variant="outline-success"
                                  className="w-100 mt-2"
                                  onClick={() =>
                                    handleSetPrimary(
                                      image.imageId,
                                      p.itemId
                                    )
                                  }
                                >
                                  Set as Primary
                                </Button>
                              )}

                              <Button
                                size="sm"
                                variant="outline-danger"
                                className="w-100 mt-2"
                                onClick={() =>
                                  handleDeleteImage(
                                    image.imageId,
                                    p.itemId
                                  )
                                }
                              >
                                Delete Image
                              </Button>

                            </div>
                          ))}

                        </div>
                      )}

                    </div>

                  </td>
                </tr>
              )}

            </React.Fragment>
          ))}

          {products.length === 0 && (
            <tr>
              <td colSpan="4" className="text-center">
                No products found.
              </td>
            </tr>
          )}

        </tbody>
      </Table>

    </section>
  );
}

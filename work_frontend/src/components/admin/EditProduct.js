import React, { useEffect, useState } from 'react';
import { Button, Form, Alert } from 'react-bootstrap';
import { Link, useNavigate, useParams } from 'react-router-dom';
import {
  getItemById, updateItem, getItemImages, uploadItemImage,
  deleteItemImage, setPrimaryItemImage, getProductImageUrl
} from '../services/ProductService';
import { getCategories } from '../services/CategoryService';
import { getApiErrorMessage } from '../services/api';

export default function EditProduct() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [categories, setCategories] = useState([]);
  const [form, setForm] = useState({ itemName: '', itemPrice: '', categoryId: '' });
  const [images, setImages] = useState([]);
  const [selectedFile, setSelectedFile] = useState(null);
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);
  const [imageBusy, setImageBusy] = useState(false);

  const loadImages = async () => {
    const response = await getItemImages(id);
    setImages(response.data || []);
  };

  useEffect(() => {
    Promise.all([getCategories(), getItemById(id), getItemImages(id)])
      .then(([cats, item, imageResponse]) => {
        setCategories(cats.data || []);
        setForm({
          itemName: item.data.itemName || '',
          itemPrice: item.data.itemPrice || '',
          categoryId: item.data.category?.categoryId || ''
        });
        setImages(imageResponse.data || []);
      })
      .catch(e => setError(getApiErrorMessage(e)));
  }, [id]);

  const change = e => setForm({ ...form, [e.target.name]: e.target.value });

  const submit = async e => {
    e.preventDefault();
    setSaving(true);
    setError('');
    try {
      await updateItem(id, {
        itemName: form.itemName.trim(),
        itemPrice: Number(form.itemPrice),
        category: { categoryId: Number(form.categoryId) }
      });
      navigate('/admin/product');
    } catch (e2) {
      setError(getApiErrorMessage(e2));
    } finally {
      setSaving(false);
    }
  };

  const uploadImage = async e => {
    e.preventDefault();
    if (!selectedFile) return;
    setImageBusy(true);
    setError('');
    try {
      await uploadItemImage(id, selectedFile);
      setSelectedFile(null);
      e.target.reset();
      await loadImages();
    } catch (uploadError) {
      setError(getApiErrorMessage(uploadError));
    } finally {
      setImageBusy(false);
    }
  };

  const choosePrimary = async imageId => {
    setImageBusy(true);
    setError('');
    try {
      await setPrimaryItemImage(imageId);
      await loadImages();
    } catch (imageError) {
      setError(getApiErrorMessage(imageError));
    } finally {
      setImageBusy(false);
    }
  };

  const removeImage = async imageId => {
    if (!window.confirm('Delete this product image?')) return;
    setImageBusy(true);
    setError('');
    try {
      await deleteItemImage(imageId);
      await loadImages();
    } catch (imageError) {
      setError(getApiErrorMessage(imageError));
    } finally {
      setImageBusy(false);
    }
  };

  return (
    <div className="container py-4" style={{ maxWidth: 760 }}>
      <h2>Edit Product</h2>
      {error && <Alert variant="danger">{error}</Alert>}
      <Form onSubmit={submit}>
        <Form.Group className="mb-3">
          <Form.Label>Category</Form.Label>
          <Form.Select name="categoryId" value={form.categoryId} onChange={change} required>
            <option value="">Choose category</option>
            {categories.map(c => <option key={c.categoryId} value={c.categoryId}>{c.categoryName}</option>)}
          </Form.Select>
        </Form.Group>
        <Form.Group className="mb-3">
          <Form.Label>Product name</Form.Label>
          <Form.Control name="itemName" value={form.itemName} maxLength={150} onChange={change} required />
        </Form.Group>
        <Form.Group className="mb-3">
          <Form.Label>Price (₹)</Form.Label>
          <Form.Control name="itemPrice" type="number" min="0.01" step="0.01" value={form.itemPrice} onChange={change} required />
        </Form.Group>
        <Button type="submit" disabled={saving}>{saving ? 'Saving...' : 'Update product'}</Button>
        <Link className="btn btn-secondary ms-2" to="/admin/product">Cancel</Link>
      </Form>

      <hr className="my-4" />
      <h3>Product Images</h3>
      <p className="text-muted">Upload JPEG, PNG, GIF or WebP images. Maximum size: 5 MB per image.</p>
      <Form onSubmit={uploadImage} className="mb-4">
        <Form.Group className="mb-2">
          <Form.Control
            type="file"
            accept="image/jpeg,image/png,image/gif,image/webp"
            onChange={e => setSelectedFile(e.target.files?.[0] || null)}
          />
        </Form.Group>
        <Button type="submit" disabled={!selectedFile || imageBusy}>
          {imageBusy ? 'Please wait...' : 'Upload image'}
        </Button>
      </Form>

      {images.length === 0
        ? <p className="text-muted">No images uploaded for this product yet.</p>
        : <div className="row g-3">
            {images.map(image => (
              <div className="col-6 col-md-4" key={image.imageId}>
                <div className="border rounded p-2 h-100">
                  <img
                    src={getProductImageUrl(image)}
                    alt={image.imageName}
                    style={{ width: '100%', height: 140, objectFit: 'contain' }}
                  />
                  <div className="small text-truncate mt-2">{image.imageName}</div>
                  {image.primaryImage && <div className="text-success small fw-bold">Primary image</div>}
                  <div className="d-flex flex-wrap gap-2 mt-2">
                    {!image.primaryImage &&
                      <Button size="sm" variant="outline-primary" disabled={imageBusy} onClick={() => choosePrimary(image.imageId)}>
                        Make primary
                      </Button>}
                    <Button size="sm" variant="outline-danger" disabled={imageBusy} onClick={() => removeImage(image.imageId)}>
                      Delete
                    </Button>
                  </div>
                </div>
              </div>
            ))}
          </div>}
    </div>
  );
}

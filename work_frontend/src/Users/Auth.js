import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Form, Button, Alert } from 'react-bootstrap';
import { createUsers } from '../components/services/UsersService';
import { getApiErrorMessage } from '../components/services/api';
export default function Auth() {
  const navigate = useNavigate(); const [form, setForm] = useState({ firstName: '', lastName: '', email: '', password: '' });
  const [error, setError] = useState(''); const [loading, setLoading] = useState(false);
  const change = e => setForm({ ...form, [e.target.name]: e.target.value });
  const submit = async e => { e.preventDefault(); setLoading(true); setError(''); try { await createUsers({ fname: form.firstName.trim(), lname: form.lastName.trim(), email: form.email.trim(), password: form.password }); navigate('/login'); } catch (e2) { setError(getApiErrorMessage(e2, 'Registration failed. Please check your details.')); } finally { setLoading(false); } };
  return <div className="container py-5" style={{ maxWidth: 500 }}><h2>Create account</h2>{error && <Alert variant="danger">{error}</Alert>}<Form onSubmit={submit}><Form.Group className="mb-3"><Form.Label>First name</Form.Label><Form.Control name="firstName" value={form.firstName} maxLength={50} onChange={change} required /></Form.Group><Form.Group className="mb-3"><Form.Label>Last name</Form.Label><Form.Control name="lastName" value={form.lastName} maxLength={50} onChange={change} required /></Form.Group><Form.Group className="mb-3"><Form.Label>Email</Form.Label><Form.Control type="email" name="email" value={form.email} maxLength={254} onChange={change} required /></Form.Group><Form.Group className="mb-3"><Form.Label>Password (12 characters minimum)</Form.Label><Form.Control type="password" name="password" value={form.password} minLength={12} maxLength={72} onChange={change} required /></Form.Group><Button type="submit" disabled={loading}>{loading ? 'Creating account...' : 'Sign up'}</Button></Form></div>;
}

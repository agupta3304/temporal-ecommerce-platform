import React, { useState, useContext } from 'react';
import { useNavigate } from 'react-router-dom';
import { Form, Button, Alert } from 'react-bootstrap';
import { userLogin } from '../services/UsersService';
import { AuthContext } from '../../context/AuthContext';
export default function Login() {
  const navigate = useNavigate(); const { adminLogin } = useContext(AuthContext);
  const [email, setEmail] = useState(''); const [password, setPassword] = useState(''); const [error, setError] = useState(''); const [loading, setLoading] = useState(false);
  const submit = async e => { e.preventDefault(); setLoading(true); setError(''); try { const res = await userLogin(email, password); const data = res.data; const role = String(data.user?.role || '').toUpperCase().replace('ROLE_', ''); if (role !== 'ADMIN') { setError('This account does not have admin access.'); return; } adminLogin(data.user, data.token); localStorage.setItem('usertype', 'admin'); navigate('/admin/category'); } catch (err) { setError(err.response?.data?.message || 'Login failed. Check email and password.'); } finally { setLoading(false); } };
  return <div className="container py-5" style={{ maxWidth: 460 }}><h2>Admin login</h2>{error && <Alert variant="danger">{error}</Alert>}<Form onSubmit={submit}><Form.Group className="mb-3"><Form.Label>Email</Form.Label><Form.Control type="email" value={email} onChange={e => setEmail(e.target.value)} required /></Form.Group><Form.Group className="mb-3"><Form.Label>Password</Form.Label><Form.Control type="password" value={password} onChange={e => setPassword(e.target.value)} required /></Form.Group><Button type="submit" disabled={loading}>{loading ? 'Signing in...' : 'Sign in'}</Button></Form></div>;
}

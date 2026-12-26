import React, { useContext } from 'react';
import { Link } from 'react-router-dom';
import { AuthContext } from '../context/AuthContext';
export default function Header() {
  const { isUserLogin, isAdminLogin } = useContext(AuthContext);
  return <div className="container"><header className="d-flex flex-wrap align-items-center justify-content-between py-3 mb-4 border-bottom"><Link to="/" className="text-dark text-decoration-none fw-bold">Online Shopping</Link>
    <nav className="nav"><Link to="/" className="nav-link">Products</Link><Link to="/cart" className="nav-link">Cart</Link>{isUserLogin && <Link to="/orders" className="nav-link">My orders</Link>}</nav>
    <div>{isUserLogin ? <Link to="/logout" className="btn btn-outline-primary">Logout</Link> : <><Link to="/login" className="btn btn-outline-primary me-2">Login</Link><Link to="/signup" className="btn btn-primary me-2">Sign up</Link></>}{isAdminLogin && <Link to="/admin/category" className="btn btn-secondary ms-2">Admin</Link>}{!isUserLogin && <Link to="/admin/login" className="btn btn-outline-secondary ms-2">Admin Login</Link>}</div>
  </header></div>;
}

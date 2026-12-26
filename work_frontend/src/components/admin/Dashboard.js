import React, { useContext, useEffect } from 'react';
import { Outlet, Link, useNavigate } from 'react-router-dom';
import { AuthContext } from '../../context/AuthContext';
import './dashboard.css';
export default function Dashboard() {
  const navigate = useNavigate(); const { isAdminLogin, logout } = useContext(AuthContext);
  useEffect(() => { if (!isAdminLogin) navigate('/admin/login', { replace: true }); }, [isAdminLogin, navigate]);
  const handleLogout = () => { logout(); navigate('/admin/login', { replace: true }); };
  if (!isAdminLogin) return null;
  return <div><header className="navbar navbar-dark bg-dark px-3"><Link className="navbar-brand" to="/admin/category">Online Shopping Admin</Link><button className="btn btn-outline-light" onClick={handleLogout}>Log out</button></header>
    <div className="container-fluid"><div className="row"><nav className="col-md-3 col-lg-2 bg-light py-3"><ul className="nav flex-column"><li className="nav-item"><Link className="nav-link" to="category">Categories</Link></li><li className="nav-item"><Link className="nav-link" to="product">Products</Link></li><li className="nav-item"><Link className="nav-link" to="orders">Orders</Link></li></ul></nav><main className="col py-3"><Outlet /></main></div></div>
  </div>;
}

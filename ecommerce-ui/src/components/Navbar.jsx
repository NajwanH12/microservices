import { NavLink } from 'react-router-dom'
import { useAuth } from '../auth/AuthContext'

export default function Navbar() {
  const { user, logout } = useAuth()

  return (
    <header className="site-header">
      <div className="navbar shell">
        <NavLink className="brand" to="/" aria-label="TechStore beranda">
          <span className="brand-mark">T</span>
          <span className="brand-copy">
            <strong>TECH<span>STORE</span></strong>
            <small>SMARTER SHOPPING</small>
          </span>
        </NavLink>

        <nav className="main-nav" aria-label="Navigasi utama">
          <NavLink to="/" end>Beranda</NavLink>
          <NavLink to="/cart">Keranjang</NavLink>
        </nav>

        {user ? (
          <div className="navbar-user">
            <span className="user-avatar">{user.name?.charAt(0)?.toUpperCase()}</span>
            <span className="navbar-user-name">
              {user.name}
              {user.role === 'admin' && <small>Admin</small>}
            </span>
            <button className="logout-button" type="button" onClick={logout}>Keluar</button>
          </div>
        ) : (
          <NavLink className="login-nav-link" to="/login">Masuk</NavLink>
        )}
      </div>
    </header>
  )
}

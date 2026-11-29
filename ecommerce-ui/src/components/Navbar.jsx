import { NavLink } from 'react-router-dom'

const USERS = [1, 2, 3, 4, 5]

export default function Navbar({ userId, onUserChange }) {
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

        <label className="user-switch">
          <span className="user-avatar">U</span>
          <span className="user-label">Akun demo</span>
          <select aria-label="Pilih akun demo" value={userId} onChange={(e) => onUserChange(Number(e.target.value))}>
            {USERS.map((id) => <option key={id} value={id}>User {id}</option>)}
          </select>
        </label>
      </div>
    </header>
  )
}

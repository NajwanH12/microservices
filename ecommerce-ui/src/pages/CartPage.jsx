import { useState } from 'react'
import { Link } from 'react-router-dom'
import { useAuth } from '../auth/AuthContext'
import { getCartDetail } from '../api/aggregate'
import { createOrder } from '../api/orderApi'
import { clearCart, removeCartItem, updateCartItem } from '../api/cartApi'
import AsyncView from '../components/AsyncView'
import ProductImage from '../components/ProductImage'
import { useAsync } from '../hooks/useAsync'
import { describeError, formatRupiah } from '../utils/format'

export default function CartPage() {
  const { user } = useAuth()
  const userId = user.id
  const { loading, data, error, reload } = useAsync(() => getCartDetail(userId), [userId])
  const [actionError, setActionError] = useState(null)
  const [checkoutOpen, setCheckoutOpen] = useState(false)
  const [checkoutLoading, setCheckoutLoading] = useState(false)
  const [completedOrder, setCompletedOrder] = useState(null)

  async function run(action) {
    setActionError(null)
    try {
      await action()
      reload()
    } catch (err) {
      setActionError(err)
    }
  }

  async function handleCheckout() {
    setActionError(null)
    setCheckoutLoading(true)
    try {
      const order = await createOrder(userId)
      setCompletedOrder(order)
      setCheckoutOpen(false)
      reload()
    } catch (err) {
      setActionError(err)
    } finally {
      setCheckoutLoading(false)
    }
  }

  return (
    <section className="cart-page">
      <div className="cart-heading">
        <div>
          <span className="section-kicker">RINGKASAN BELANJA</span>
          <h1>Keranjang belanja</h1>
          <p>Periksa kembali produk pilihanmu sebelum melanjutkan.</p>
        </div>
        <Link className="continue-shopping" to="/">← Lanjut belanja</Link>
      </div>

      {completedOrder && (
        <div className="checkout-success">
          <div className="checkout-success-icon">✓</div>
          <span className="section-kicker">CHECKOUT BERHASIL</span>
          <h2>Pesanan berhasil dibuat!</h2>
          <p>Pesananmu sudah tersimpan di Order Service dan keranjang telah dikosongkan.</p>
          <div className="checkout-order-meta">
            <div><span>Nomor pesanan</span><strong>#{completedOrder.id}</strong></div>
            <div><span>Status</span><strong className="pending-status">{completedOrder.status || 'PENDING'}</strong></div>
            <div><span>Total pesanan</span><strong>{formatRupiah(completedOrder.total_amount)}</strong></div>
          </div>
          <p className="checkout-demo-note">Catatan: ini adalah checkout demonstrasi. Pembayaran online/payment gateway belum diaktifkan.</p>
          <Link className="primary-button" to="/">Kembali ke beranda</Link>
        </div>
      )}

      {actionError && <p className="alert alert-error">{describeError(actionError)}</p>}

      {!completedOrder && (
        <AsyncView loading={loading} error={error} onRetry={reload}>
          {data && data.items.length === 0 && (
            <div className="empty-state cart-empty">
              <span className="empty-icon">🛒</span>
              <h2>Keranjangmu masih kosong</h2>
              <p>Yuk, temukan produk teknologi yang kamu butuhkan.</p>
              <Link className="primary-button" to="/">Jelajahi produk</Link>
            </div>
          )}
          {data && data.items.length > 0 && (
            <div className="cart-layout">
              <div className="cart-items-panel">
                <div className="cart-panel-heading">
                  <h2>Produk pilihan</h2>
                  <span>{data.items.length} item</span>
                </div>
                <div className="cart-items-list">
                  {data.items.map((item) => (
                    <article className="cart-item" key={item.id}>
                      <div className="cart-item-image">
                        {item.product ? <ProductImage image={item.product.image} alt={item.product.name} className="cart-product-image" /> : <span>▧</span>}
                      </div>
                      <div className="cart-item-main">
                        <span className="product-category">TECHNOLOGY</span>
                        <h3>{item.product ? item.product.name : 'Produk tidak tersedia'}</h3>
                        <p className="cart-unit-price">{item.product ? formatRupiah(item.product.price) : '-'}</p>
                        <div className="cart-item-controls">
                          <div className="quantity-control">
                            <button type="button" aria-label="Kurangi jumlah" disabled={item.quantity <= 1} onClick={() => run(() => updateCartItem(item.id, item.quantity - 1))}>−</button>
                            <span>{item.quantity}</span>
                            <button type="button" aria-label="Tambah jumlah" onClick={() => run(() => updateCartItem(item.id, item.quantity + 1))}>+</button>
                          </div>
                          <button className="remove-button" type="button" onClick={() => run(() => removeCartItem(item.id))}>Hapus</button>
                        </div>
                      </div>
                      <strong className="cart-line-total">{item.product ? formatRupiah(Number(item.product.price) * item.quantity) : '-'}</strong>
                    </article>
                  ))}
                </div>
                <button className="clear-cart-button" type="button" onClick={() => run(() => clearCart(userId))}>Kosongkan keranjang</button>
              </div>

              <aside className="order-summary">
                <span className="section-kicker">TOTAL BELANJA</span>
                <h2>Ringkasan</h2>
                <div className="summary-row"><span>Total item</span><strong>{data.items.reduce((sum, item) => sum + item.quantity, 0)} barang</strong></div>
                <div className="summary-row"><span>Subtotal</span><strong>{formatRupiah(data.totalPrice)}</strong></div>
                <div className="summary-row"><span>Pengiriman</span><strong className="muted">Belum dihitung</strong></div>
                <div className="summary-divider" />
                <div className="summary-total"><span>Total sementara</span><strong>{formatRupiah(data.totalPrice)}</strong></div>
                <button className="primary-button checkout-placeholder" type="button" onClick={() => setCheckoutOpen(true)} disabled={loading || checkoutLoading}>
                  Lanjut ke Checkout
                </button>
                <p className="checkout-note">Pesanan akan dibuat dengan status menunggu pembayaran.</p>
              </aside>
            </div>
          )}
        </AsyncView>
      )}

      {checkoutOpen && data && data.items.length > 0 && (
        <div className="checkout-overlay" role="presentation" onClick={() => !checkoutLoading && setCheckoutOpen(false)}>
          <div className="checkout-dialog" role="dialog" aria-modal="true" aria-labelledby="checkout-title" onClick={(event) => event.stopPropagation()}>
            <span className="section-kicker">KONFIRMASI PESANAN</span>
            <h2 id="checkout-title">Buat pesanan sekarang?</h2>
            <p>Order Service akan menyimpan pesanan untuk akun demo <strong>User {userId}</strong>. Stok akan diperiksa kembali sebelum pesanan dibuat.</p>
            <div className="checkout-confirm-total"><span>Total pesanan</span><strong>{formatRupiah(data.totalPrice)}</strong></div>
            <p className="checkout-demo-note">Pembayaran online belum tersedia. Checkout ini hanya membuat pesanan dengan status PENDING.</p>
            <div className="checkout-dialog-actions">
              <button className="secondary-button" type="button" disabled={checkoutLoading} onClick={() => setCheckoutOpen(false)}>Batal</button>
              <button className="primary-button" type="button" disabled={checkoutLoading} onClick={handleCheckout}>{checkoutLoading ? 'Memproses...' : 'Ya, buat pesanan'}</button>
            </div>
          </div>
        </div>
      )}
    </section>
  )
}

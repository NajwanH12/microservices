import { useState } from 'react'
import { Link, useLocation, useNavigate, useParams } from 'react-router-dom'
import { useAuth } from '../auth/AuthContext'
import { getProductDetail } from '../api/aggregate'
import { addToCart } from '../api/cartApi'
import { deleteProduct } from '../api/productApi'
import AsyncView from '../components/AsyncView'
import ReviewForm from '../components/ReviewForm'
import StarRating from '../components/StarRating'
import ProductImage from '../components/ProductImage'
import { useAsync } from '../hooks/useAsync'
import { describeError, formatRupiah } from '../utils/format'

export default function ProductDetailPage() {
  const { id } = useParams()
  const { user } = useAuth()
  const navigate = useNavigate()
  const location = useLocation()
  const { loading, data, error, reload } = useAsync(() => getProductDetail(id), [id])
  const [quantity, setQuantity] = useState('1')
  const [cartMessage, setCartMessage] = useState(null)

  async function handleDelete() {
    try {
      await deleteProduct(id)
      navigate('/')
    } catch (err) {
      setCartMessage({ type: 'error', text: describeError(err) })
    }
  }

  async function handleAddToCart() {
    if (!user) {
      navigate('/login', { state: { from: location.pathname } })
      return
    }

    const amount = Math.max(1, Number(quantity) || 1)
    try {
      await addToCart(user.id, Number(id), amount)
      setCartMessage({ type: 'success', text: 'Produk berhasil dimasukkan ke keranjang.' })
    } catch (err) {
      setCartMessage({ type: 'error', text: describeError(err) })
    }
  }

  return (
    <section className="detail-page">
      <Link className="back-link" to="/">← Kembali ke produk</Link>
      <AsyncView loading={loading} error={error} onRetry={reload}>
        {data && (
          <>
            <div className="detail-layout">
              <div className="detail-visual">
                <span className="detail-image-label">PRODUCT PREVIEW</span>
                <ProductImage image={data.product.image} alt={data.product.name} className="product-detail-image" />
              </div>
              <div className="detail-content">
                <span className="section-kicker">DETAIL PRODUK</span>
                <h1>{data.product.name}</h1>
                <div className="detail-rating">
                  {data.reviews && <StarRating average={data.reviews.summary.average_rating} total={data.reviews.summary.total_reviews} />}
                </div>
                <p className="detail-description">{data.product.description}</p>
                <div className="detail-price-panel">
                  <span>Harga produk</span>
                  <strong>{formatRupiah(data.product.price)}</strong>
                  <small className={Number(data.product.stock) > 0 ? 'available-text' : 'unavailable-text'}>
                    {Number(data.product.stock) > 0 ? `✓ Stok tersedia: ${data.product.stock}` : 'Stok sedang habis'}
                  </small>
                </div>
                <div className="purchase-row">
                  <label className="quantity-field">
                    <span>Jumlah</span>
                    <input type="number" min="1" max={data.product.stock} value={quantity} aria-label="Jumlah produk" onChange={(e) => setQuantity(e.target.value)} />
                  </label>
                  <button className="primary-button add-cart-button" type="button" disabled={Number(data.product.stock) <= 0} onClick={handleAddToCart}>
                    + Masukkan ke keranjang
                  </button>
                  {user?.role === 'admin' && (
                    <button className="danger-button" type="button" onClick={handleDelete}>Hapus produk</button>
                  )}
                </div>
                {cartMessage && <p className={`alert alert-${cartMessage.type}`}>{cartMessage.text}</p>}
                <div className="detail-assurance">
                  <span>✓ Informasi produk</span>
                  <span>↗ Dikelola Product Service</span>
                </div>
              </div>
            </div>

            <section className="reviews-section">
              <div className="section-heading">
                <div>
                  <span className="section-kicker">PENILAIAN PENGGUNA</span>
                  <h2>Rating & ulasan</h2>
                </div>
              </div>
              {data.reviews ? (
                <ul className="reviews">
                  {data.reviews.reviews.map((review) => (
                    <li className="review-card" key={review.id}>
                      <div className="review-avatar">U</div>
                      <div className="review-body">
                        <div className="review-topline">
                          <strong>User {review.user_id}</strong>
                          <small className="muted">{new Date(review.created_at).toLocaleDateString('id-ID')}</small>
                        </div>
                        <StarRating average={review.rating} total={1} compact />
                        <p>{review.comment || <em className="muted">Tanpa komentar</em>}</p>
                      </div>
                    </li>
                  ))}
                  {data.reviews.reviews.length === 0 && <li className="empty-review">Belum ada ulasan untuk produk ini.</li>}
                </ul>
              ) : <p className="alert alert-error">Review tidak dapat dimuat saat ini.</p>}
              <ReviewForm productId={Number(id)} onCreated={reload} />
            </section>
          </>
        )}
      </AsyncView>
    </section>
  )
}

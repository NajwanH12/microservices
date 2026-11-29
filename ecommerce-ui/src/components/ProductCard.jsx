import { Link } from 'react-router-dom'
import { formatRupiah } from '../utils/format'
import StarRating from './StarRating'
import ProductImage from './ProductImage'

export default function ProductCard({ product }) {
  const { id, name, price, stock, rating, image } = product
  const available = Number(stock) > 0

  return (
    <article className="product-card">
      <Link className="product-visual" to={`/products/${id}`} aria-label={`Lihat ${name}`}>
        <span className={`stock-badge ${available ? 'in-stock' : 'out-stock'}`}>
          {available ? 'Tersedia' : 'Stok habis'}
        </span>
        <ProductImage image={image} alt={name} className="product-card-image" />
      </Link>
      <div className="product-info">
        <span className="product-category">TECHNOLOGY</span>
        <h3><Link to={`/products/${id}`}>{name}</Link></h3>
        <div className="product-rating">
          {rating ? <StarRating average={rating.average_rating} total={rating.total_reviews} /> : <span className="muted">Belum ada ulasan</span>}
        </div>
        <div className="product-card-bottom">
          <div>
            <span className="price-caption">Harga</span>
            <p className="price">{formatRupiah(price)}</p>
          </div>
          <Link className="view-product" to={`/products/${id}`} aria-label={`Lihat detail ${name}`}>→</Link>
        </div>
      </div>
    </article>
  )
}

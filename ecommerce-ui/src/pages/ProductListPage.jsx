import { getProductsWithRating } from '../api/aggregate'
import AsyncView from '../components/AsyncView'
import ProductCard from '../components/ProductCard'
import { useAsync } from '../hooks/useAsync'

export default function ProductListPage() {
  const { loading, data, error, reload } = useAsync(getProductsWithRating)

  return (
    <>
      <section className="hero-banner">
        <div className="hero-copy">
          <span className="eyebrow"><span className="eyebrow-dot" /> PILIHAN TEKNOLOGI HARI INI</span>
          <h1>Upgrade cara kamu <span>beraktivitas.</span></h1>
          <p>Temukan perangkat teknologi pilihan untuk mendukung produktivitas, kreativitas, dan hiburanmu.</p>
          <a className="hero-cta" href="#koleksi">Jelajahi produk <span aria-hidden="true">→</span></a>
          <div className="hero-proof">
            <span>✦ Produk pilihan</span>
            <span>✓ Info stok tersedia</span>
            <span>★ Rating pengguna</span>
          </div>
        </div>
        <div className="hero-art" aria-hidden="true">
          <div className="hero-orbit orbit-one" />
          <div className="hero-orbit orbit-two" />
          <div className="hero-device device-back">⌨</div>
          <div className="hero-device device-front">◉</div>
          <span className="floating-chip chip-top">TECH</span>
          <span className="floating-chip chip-bottom">FUTURE READY</span>
        </div>
      </section>

      <section className="catalog-section" id="koleksi">
        <div className="section-heading">
          <div>
            <span className="section-kicker">KOLEKSI KAMI</span>
            <h2>Jelajahi produk</h2>
            <p className="section-subtitle">Perangkat pilihan untuk kebutuhan digitalmu.</p>
          </div>
          {data && <span className="product-count">{data.length} produk tersedia</span>}
        </div>

        <AsyncView loading={loading} error={error} onRetry={reload}>
          {data && data.length > 0 ? (
            <div className="product-grid">
              {data.map((product) => <ProductCard key={product.id} product={product} />)}
            </div>
          ) : data && (
            <div className="empty-state">
              <span className="empty-icon">⌕</span>
              <h3>Produk belum tersedia</h3>
              <p>Silakan periksa kembali nanti.</p>
            </div>
          )}
        </AsyncView>
      </section>
    </>
  )
}

import { Component } from 'react';

/** Bir bölüm hata verirse bütün uygulama boş kalmaz; çözülen sorular korunur. */
export default class ErrorBoundary extends Component {
  state = { error: null };

  static getDerivedStateFromError(error) { return { error }; }

  componentDidCatch(error, info) { console.error('KlinikIQ ekran hatası', error, info?.componentStack); }

  componentDidUpdate(previous) {
    if (this.state.error && previous.resetKey !== this.props.resetKey) this.setState({ error: null });
  }

  render() {
    if (!this.state.error) return this.props.children;
    return (
      <section className="page" role="alert">
        <div className="sheet">
          <h1>Bu ekran açılamadı</h1>
          <p>Yanıtların ve ilerlemen kayıtlı. Sayfayı yenile ya da soldaki menüden başka bir bölüme geç.</p>
          <p><button type="button" className="btn primary" onClick={() => window.location.reload()}>Sayfayı yenile</button></p>
        </div>
      </section>
    );
  }
}

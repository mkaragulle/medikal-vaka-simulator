import React, { lazy, Suspense } from 'react';
import { createRoot } from 'react-dom/client';
import '@fontsource-variable/ibm-plex-sans';
import '@fontsource-variable/source-serif-4/opsz.css';
import './styles/app.css';
import ErrorBoundary from './components/ErrorBoundary.jsx';

// Vaka bankası büyük olduğu için uygulama ayrı parçada iner; bu sırada boş ekran yerine bilgi görünür.
const App = lazy(async () => { const app = await import('./App.jsx'); await app.prepareSession(); return app; });

function Loading() {
  return <div role="status" style={{ minHeight: '100dvh', display: 'grid', placeContent: 'center', textAlign: 'center', gap: 6, fontFamily: 'inherit' }}><strong style={{ fontSize: 24 }}>KlinikIQ</strong><span>Hazırlanıyor…</span></div>;
}

createRoot(document.getElementById('root')).render(<ErrorBoundary><Suspense fallback={<Loading />}><App /></Suspense></ErrorBoundary>);

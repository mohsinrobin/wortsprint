import React from 'react';
import ReactDOM from 'react-dom/client';
import App from './App';
import { ErrorBoundary } from './components/ErrorBoundary';
import './fonts';
import './index.css';
import { useStore } from './store/useStore';

// Ask the browser not to evict saved progress (mobile Safari clears idle sites).
void navigator.storage?.persist?.().catch(() => {});

// Start without a network and install to the home screen (decision 0013). Not in
// dev: the dev server has no built files to cache.
if (import.meta.env.PROD && 'serviceWorker' in navigator) {
  window.addEventListener('load', () => void navigator.serviceWorker.register(`${import.meta.env.BASE_URL}sw.js`).catch(() => {}));
}

if (import.meta.env.DEV) (window as unknown as { __ws: typeof useStore }).__ws = useStore;

ReactDOM.createRoot(document.getElementById('root')!).render(
  <React.StrictMode>
    <ErrorBoundary>
      <App />
    </ErrorBoundary>
  </React.StrictMode>,
);

import { createRoot } from 'react-dom/client';
import App from './App.tsx';
import { ErrorBoundary } from './components/ErrorBoundary.tsx';
import { initAdSense } from './lib/adsense.ts';
import { initServiceWorkerAutoUpdate } from './lib/swUpdate.ts';
import './index.css';

void initServiceWorkerAutoUpdate();
initAdSense();

createRoot(document.getElementById('root')!).render(
  <ErrorBoundary>
    <App />
  </ErrorBoundary>
);

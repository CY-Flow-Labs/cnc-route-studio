import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import './styles.css';
import './layout-fixes.css';

async function start() {
  const query = new URLSearchParams(location.search);
  let page;
  if (query.get('demo') === 'fixture') {
    const { default: FixtureDemo } = await import('./FixtureDemoPage');
    page = <FixtureDemo/>;
  } else {
    const { default: App } = await import('./App');
    const height = query.get('example') === 'fixture' ? query.get('z') ?? '5' : undefined;
    page = <App fixtureHeight={height}/>;
  }
  createRoot(document.getElementById('root')!).render(<StrictMode>{page}</StrictMode>);
}

// Local desktop builds formerly used a service worker. On shared Pages origins,
// leave other projects' service workers and caches alone.
if (['localhost', '127.0.0.1', '[::1]'].includes(location.hostname)) {
  navigator.serviceWorker?.getRegistrations().then(items => items.forEach(item => item.unregister()));
  window.caches?.keys().then(keys => keys.forEach(key => caches.delete(key)));
}
void start();

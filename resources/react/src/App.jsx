import { useState } from 'react';
import { AppShell } from './components/AppShell.jsx';

// Keep this list outside the component so its identity stays stable between renders.
const NAV_ITEMS = [
  { id: 'overview', label: 'Overview' },
  { id: 'library', label: 'Library' },
  { id: 'settings', label: 'Settings' }
];

export default function App() {
  const [view, setView] = useState('overview');
  return (
    <AppShell brand={'__APP_NAME__'} navItems={NAV_ITEMS} activeId={view} onSelect={setView} storageKey="__THEME_KEY__" lang="__APP_LANG__">
      <section className="sheet">
        <h2>{NAV_ITEMS.find((item) => item.id === view).label}</h2>
        <p className="sheet-subtitle">Replace this section with your own content.</p>
      </section>
    </AppShell>
  );
}

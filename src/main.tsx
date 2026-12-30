import { StrictMode } from 'react';
import { I18nProvider } from 'react-aria-components';
import { createRoot } from 'react-dom/client';
import { App } from './App';

const root = document.getElementById('root');
if (!root) throw new Error('index.html has no #root');

// React Aria's own texts follow the interface, not the browser's language.
createRoot(root).render(
  <StrictMode>
    <I18nProvider locale="pt-BR">
      <App />
    </I18nProvider>
  </StrictMode>,
);

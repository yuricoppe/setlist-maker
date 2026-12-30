import { StrictMode } from 'react';
import { I18nProvider } from 'react-aria-components';
import { createRoot } from 'react-dom/client';
import { App } from './App';
import '@fontsource/anton/400.css';
import '@fontsource-variable/archivo/wdth.css';
import './tokens.css';
import './styles.css';

declare module 'react' {
  interface CSSProperties {
    [customProperty: `--${string}`]: string | number | undefined;
  }
}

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

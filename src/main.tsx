// PROTOTYPE, never merged. Three directions for the open Setlist, switchable via ?variant= and ?state=, on the real route.
import { createRoot } from 'react-dom/client';
import '@fontsource/anton/400.css';
import '@fontsource/barlow-condensed/600.css';
import '@fontsource/barlow-condensed/700.css';
import '@fontsource-variable/archivo/wdth.css';
import '@fontsource-variable/bricolage-grotesque/index.css';
import './prototype/style.css';
import { Prototype } from './prototype/Prototype';
createRoot(document.getElementById('root')!).render(<Prototype />);

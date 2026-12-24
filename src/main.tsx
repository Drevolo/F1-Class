import {listen} from './audio/events';
import {boot} from './app/Partida';
import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { App } from './app/App';
import './app/tokens.css';
import './app/app.css';
import './app/tables.css';
import './app/screens.css';
import './app/screens2.css';

import './app/finish.css';
import './app/team.css';
import './app/pixel.css';
import './app/entry.css';
import './app/season.css';
boot();listen();
const root = document.getElementById('root');
if (!root) throw new Error('Root element #root not found');

createRoot(root).render(
  <StrictMode>
    <App />
  </StrictMode>,
);

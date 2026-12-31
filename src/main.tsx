import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { HintMemory } from './storage/HintMemory';
import { LocalWorkspaceStore } from './storage/WorkspaceStore';
import { App } from './ui/App';
import './ui/styles.css';

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App store={new LocalWorkspaceStore(window.localStorage)} hints={new HintMemory(window.localStorage)} />
  </StrictMode>,
);

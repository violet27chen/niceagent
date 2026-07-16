import React from 'react';
import { createRoot } from 'react-dom/client';
import App from './App';
import './styles.css';

const initial = window.__NICEAGENT__;

const rootEl = document.getElementById('root');
createRoot(rootEl).render(<App initial={initial} />);

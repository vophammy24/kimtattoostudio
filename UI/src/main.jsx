import React from 'react';
import { createRoot } from 'react-dom/client';
import '@fontsource-variable/playfair-display';
import '@fontsource-variable/playfair-display/wght-italic.css';
import '@fontsource-variable/plus-jakarta-sans';
import App from './App.jsx';
import './styles/tokens.css';
import './styles/global.css';
import './components/brand/brand-logo.css';
import './components/layout/navbar.css';
import './components/layout/footer.css';
import './features/landing/landing.css';
import './features/appointment/appointment.css';
import './pages/policy.css';

createRoot(document.getElementById('root')).render(<App page={document.body.dataset.page} />);

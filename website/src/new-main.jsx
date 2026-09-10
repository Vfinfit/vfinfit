import React from 'react';
import { createRoot } from 'react-dom/client';
import NewWebsite from './new-site/NewWebsite.jsx';
import './new-site/new-site.css';

createRoot(document.getElementById('root')).render(<React.StrictMode><NewWebsite /></React.StrictMode>);

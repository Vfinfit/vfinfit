import React from 'react'
import ReactDOM from 'react-dom/client'
import NewWebsite from './new-site/NewWebsite.jsx'
import './new-site/new-site.css'
import './new-site/auth.css'
import './new-site/subscriptions.css'

ReactDOM.createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    <NewWebsite />
  </React.StrictMode>,
)

import React from 'react'
import ReactDOM from 'react-dom/client'
import App from './App'
import './index.css'
import { Toaster } from 'react-hot-toast'
import { initializePlatform } from './services/integrationInitializers'

// Initialize platform systems before rendering
initializePlatform().then(({ success, error }) => {
  if (success) {
    console.log('✅ Platform initialized successfully');
    
    ReactDOM.createRoot(document.getElementById('root')!).render(
      <React.StrictMode>
        <App />
        <Toaster position="top-right" />
      </React.StrictMode>,
    );
  } else {
    console.error('❌ Platform initialization failed:', error);
    // Error screen already displayed by productionValidation.ts
  }
});

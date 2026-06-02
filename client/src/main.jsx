import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { HelmetProvider } from "react-helmet-async";
import './index.css'
import App from './App.jsx'
import { StoreProvider } from "./context/storeContext";


createRoot(document.getElementById('root')).render(
  <HelmetProvider>
    <StoreProvider>
      <App/>
    </StoreProvider>
  </HelmetProvider>,
)

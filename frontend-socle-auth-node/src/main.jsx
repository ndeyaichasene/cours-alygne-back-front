import { createRoot } from 'react-dom/client';
import { StrictMode } from 'react';
import App from './App';
import './App.css';
import './Gestion.css';
import './components/lives/Lives.css';
// import './PleineLargeur.css';

const root = createRoot(document.getElementById('root'));

root.render(
<StrictMode>
    <App/>
  </StrictMode>,
);

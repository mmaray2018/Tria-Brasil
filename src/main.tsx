import {createRoot} from 'react-dom/client';
import App from './App.tsx';
import './index.css';
import {applyDisguiseToDocument} from './lib/appDisguise';

applyDisguiseToDocument();

createRoot(document.getElementById('root')!).render(<App />);

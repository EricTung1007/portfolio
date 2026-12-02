import { createRoot } from 'react-dom/client';
import App from './App.js';
import { CursorField } from './ascii-motion.js';
import './index.css';
import './motion.js';

createRoot(document.getElementById('root')!).render(<><App /><CursorField /></>);

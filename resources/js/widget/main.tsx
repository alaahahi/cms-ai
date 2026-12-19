import { createRoot } from 'react-dom/client';
import { Widget } from './Widget';
import './widget.css';

const mount = document.getElementById('hayat-assistant');
if (mount) createRoot(mount).render(<Widget />);

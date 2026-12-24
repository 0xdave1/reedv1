import { createRoot } from 'react-dom/client';
import { FirebaseAuthProvider } from './firebase/FirebaseAuthContext';
import { FirebaseErrorBoundary } from './firebase/FirebaseErrorBoundary';
import App from './App.tsx';
import './index.css';

createRoot(document.getElementById('root')!).render(
  <FirebaseErrorBoundary>
    <FirebaseAuthProvider>
      <App />
    </FirebaseAuthProvider>
  </FirebaseErrorBoundary>
);

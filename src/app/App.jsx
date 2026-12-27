import { BrowserRouter } from 'react-router-dom';
import { AuthProvider } from '../contexts/AuthContext';
import { AppRoutes } from '../routes/AppRoutes';

/**
 * Komposisi root aplikasi WebGIS Pemantauan Stunting.
 * Hanya bertanggung jawab atas penyediaan provider dan routing.
 */
export default function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <AppRoutes />
      </AuthProvider>
    </BrowserRouter>
  );
}

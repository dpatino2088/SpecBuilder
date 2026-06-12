import { Navigate, Route, Routes } from 'react-router-dom';
import { Layout } from './components/Layout';
import { ProtectedRoute } from './components/ProtectedRoute';
import { LoginPage } from './pages/LoginPage';
import { SkuGeneratorPage } from './pages/SkuGeneratorPage';
import { SpecSheetPage } from './pages/SpecSheetPage';

export default function App() {
  return (
    <Routes>
      <Route path="/login" element={<LoginPage />} />
      <Route
        element={
          <ProtectedRoute>
            <Layout />
          </ProtectedRoute>
        }
      >
        <Route path="/sku" element={<SkuGeneratorPage />} />
        <Route path="/specs" element={<SpecSheetPage />} />
      </Route>
      <Route path="/" element={<Navigate to="/sku" replace />} />
      <Route path="*" element={<Navigate to="/sku" replace />} />
    </Routes>
  );
}

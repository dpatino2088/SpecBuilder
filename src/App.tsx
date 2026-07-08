import { Navigate, Route, Routes } from 'react-router-dom';
import { Layout } from './components/Layout';
import { ProtectedRoute } from './components/ProtectedRoute';
import { LoginPage } from './pages/LoginPage';
import { RequestsListPage } from './pages/RequestsListPage';
import { RequestDetailPage } from './pages/RequestDetailPage';
import { ItemBuilderPage } from './pages/ItemBuilderPage';
import { BrandsPage } from './pages/BrandsPage';
import { UsersPage } from './pages/UsersPage';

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
        <Route path="/requests" element={<RequestsListPage />} />
        <Route path="/requests/:requestId" element={<RequestDetailPage />} />
        <Route path="/requests/:requestId/items/new" element={<ItemBuilderPage />} />
        <Route path="/requests/:requestId/items/:itemId" element={<ItemBuilderPage />} />
        <Route path="/brands" element={<BrandsPage />} />
        <Route path="/users" element={<UsersPage />} />
      </Route>
      <Route path="/" element={<Navigate to="/requests" replace />} />
      <Route path="/specs" element={<Navigate to="/requests" replace />} />
      <Route path="*" element={<Navigate to="/requests" replace />} />
    </Routes>
  );
}

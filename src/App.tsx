import { Navigate, Route, Routes } from 'react-router-dom';
import { Layout } from './components/Layout';
import { ProtectedRoute } from './components/ProtectedRoute';
import { LoginPage } from './pages/LoginPage';
import { SheetsListPage } from './pages/SheetsListPage';
import { SpecSheetPage } from './pages/SpecSheetPage';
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
        <Route path="/specs" element={<SheetsListPage />} />
        <Route path="/specs/new" element={<SpecSheetPage />} />
        <Route path="/specs/:id" element={<SpecSheetPage />} />
        <Route path="/users" element={<UsersPage />} />
      </Route>
      <Route path="/" element={<Navigate to="/specs" replace />} />
      <Route path="*" element={<Navigate to="/specs" replace />} />
    </Routes>
  );
}

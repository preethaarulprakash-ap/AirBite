import { Navigate, Route, Routes } from 'react-router-dom';
import Navbar from './components/Navbar';
import Footer from './components/Footer';
import AiChatWidget from './components/AiChatWidget';
import ProtectedRoute from './components/ProtectedRoute';

import LandingPage from './pages/LandingPage';
import LoginPage from './pages/LoginPage';
import RegisterPage from './pages/RegisterPage';
import OwnerRegisterPage from './pages/OwnerRegisterPage';
import PassengerHome from './pages/PassengerHome';
import SoloBitePage from './pages/SoloBitePage';
import RestaurantDetailPage from './pages/RestaurantDetailPage';
import MealMatePage from './pages/MealMatePage';
import ProfilePage from './pages/ProfilePage';
import OwnerDashboardPage from './pages/OwnerDashboardPage';

export default function App() {
  return (
    <div className="flex min-h-screen flex-col bg-navy-50 text-navy-900">
      <Navbar />
      <main className="flex-1">
        <Routes>
          <Route path="/" element={<LandingPage />} />
          <Route path="/login" element={<LoginPage />} />
          <Route path="/register" element={<RegisterPage />} />
          <Route path="/owner/register" element={<OwnerRegisterPage />} />

          {/* Public restaurant discovery */}
          <Route path="/solo-bite" element={<SoloBitePage />} />
          <Route path="/restaurants/:id" element={<RestaurantDetailPage />} />

          {/* Strictly Passenger-only routes */}
          <Route
            path="/home"
            element={
              <ProtectedRoute role="passenger">
                <PassengerHome />
              </ProtectedRoute>
            }
          />
          <Route
            path="/meal-mate"
            element={
              <ProtectedRoute role="passenger">
                <MealMatePage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/profile"
            element={
              <ProtectedRoute role="passenger">
                <ProfilePage />
              </ProtectedRoute>
            }
          />

          {/* Strictly Restaurant Owner-only route */}
          <Route
            path="/owner"
            element={
              <ProtectedRoute role="owner">
                <OwnerDashboardPage />
              </ProtectedRoute>
            }
          />

          {/* Fallback — zero admin routes anywhere */}
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </main>
      <Footer />
      {/* Internally strictly hidden unless authenticated as a passenger */}
      <AiChatWidget />
    </div>
  );
}

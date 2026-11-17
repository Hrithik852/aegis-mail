import React, { useState } from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider, useAuth } from './context/AuthContext';
import { OnboardingPage } from './pages/OnboardingPage';
import { AssistantDashboardPage } from './pages/AssistantDashboardPage';
import { ClientPortalPage } from './pages/ClientPortalPage';
import { ProviderConnectModal } from './components/onboarding/ProviderConnectModal';

function AppRoutes() {
  const { user } = useAuth();
  const [connectModalOpen, setConnectModalOpen] = useState(false);

  if (!user) {
    return (
      <Routes>
        <Route path="/" element={<OnboardingPage />} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    );
  }

  const isAssistant = user.role === 'ASSISTANT';

  return (
    <>
      <ProviderConnectModal
        isOpen={connectModalOpen}
        onClose={() => setConnectModalOpen(false)}
      />
      <Routes>
        <Route
          path="/dashboard"
          element={
            isAssistant ? (
              <AssistantDashboardPage onOpenConnectModal={() => setConnectModalOpen(true)} />
            ) : (
              <Navigate to="/client" replace />
            )
          }
        />
        <Route
          path="/client"
          element={
            !isAssistant ? (
              <ClientPortalPage onOpenConnectModal={() => setConnectModalOpen(true)} />
            ) : (
              <Navigate to="/dashboard" replace />
            )
          }
        />
        <Route
          path="/"
          element={<Navigate to={isAssistant ? '/dashboard' : '/client'} replace />}
        />
        <Route
          path="*"
          element={<Navigate to={isAssistant ? '/dashboard' : '/client'} replace />}
        />
      </Routes>
    </>
  );
}

export default function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <AppRoutes />
      </AuthProvider>
    </BrowserRouter>
  );
}

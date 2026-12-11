import { BrowserRouter, Navigate, Route, Routes } from "react-router-dom";
import { SahaErrorBoundary } from "./components/saha/SahaUi";
import { LoginPage } from "./pages/LoginPage";
import { RegisterPage } from "./pages/RegisterPage";
import { AuthHandoffPage } from "./pages/AuthHandoffPage";
import { ResetPasswordPage } from "./pages/ResetPasswordPage";
import { SahaDashboardPage } from "./pages/SahaDashboardPage";
import { VerifySahaPage } from "./pages/VerifySahaPage";

export function App() {
  return (
    <SahaErrorBoundary>
      <BrowserRouter>
        <Routes>
          <Route path="/login" element={<LoginPage />} />
          <Route path="/register" element={<RegisterPage />} />
          <Route path="/reset-password" element={<ResetPasswordPage />} />
          <Route path="/auth/handoff" element={<AuthHandoffPage />} />
          <Route path="/verify/:attendantId" element={<VerifySahaPage />} />
          <Route path="/dashboard" element={<SahaDashboardPage />} />
          <Route path="*" element={<Navigate to="/dashboard" replace />} />
        </Routes>
      </BrowserRouter>
    </SahaErrorBoundary>
  );
}

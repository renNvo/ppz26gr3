import { BrowserRouter, Navigate, Outlet, Route, Routes } from "react-router-dom";
import { isLoggedIn } from "@/api";
import { DashboardPage } from "@/pages/DashboardPage";
import { HistoryPage } from "@/pages/HistoryPage";
import { LiveQuizPage } from "@/pages/LiveQuizPage";
import { LoginPage } from "@/pages/LoginPage";
import { QuizPage } from "@/pages/QuizPage";
import { RegisterPage } from "@/pages/RegisterPage";
import { SetDetailPage } from "@/pages/SetDetailPage";
import { StudyPage } from "@/pages/StudyPage";

function RequireAuth() {
  return isLoggedIn() ? <Outlet /> : <Navigate to="/login" replace />;
}

function GuestOnly() {
  return isLoggedIn() ? <Navigate to="/dashboard" replace /> : <Outlet />;
}

export function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route element={<GuestOnly />}>
          <Route path="/login" element={<LoginPage />} />
          <Route path="/register" element={<RegisterPage />} />
        </Route>

        <Route element={<RequireAuth />}>
          <Route path="/dashboard" element={<DashboardPage />} />
          <Route path="/sets" element={<DashboardPage />} />
          <Route path="/sets/:setId" element={<SetDetailPage />} />
          <Route path="/sets/:setId/study" element={<StudyPage />} />
          <Route path="/sets/:setId/quiz" element={<QuizPage />} />
          <Route path="/history" element={<HistoryPage />} />
        </Route>

        <Route path="/live" element={<LiveQuizPage />} />
        <Route path="/" element={<Navigate to="/dashboard" replace />} />
        <Route path="*" element={<Navigate to="/dashboard" replace />} />
      </Routes>
    </BrowserRouter>
  );
}

export default App;

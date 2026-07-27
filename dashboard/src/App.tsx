import { Navigate, Route, Routes } from "react-router-dom";
import { ApiKeyGate } from "./components/ApiKeyGate";
import { Layout } from "./components/Layout";
import { DevicesPage } from "./pages/DevicesPage";
import { NotificationsPage } from "./pages/NotificationsPage";
import { SettingsPage } from "./pages/SettingsPage";

export default function App() {
  return (
    <ApiKeyGate>
      <Layout>
        <Routes>
          <Route path="/" element={<Navigate to="/devices" replace />} />
          <Route path="/devices" element={<DevicesPage />} />
          <Route path="/notifications" element={<NotificationsPage />} />
          <Route path="/settings" element={<SettingsPage />} />
          <Route path="/settings/:deviceId" element={<SettingsPage />} />
          <Route path="*" element={<Navigate to="/devices" replace />} />
        </Routes>
      </Layout>
    </ApiKeyGate>
  );
}

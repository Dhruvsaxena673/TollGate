import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";
import { AuthProvider } from "./context/AuthContext.js";
import ProtectedRoute from "./components/ProtectedRoute.js";
import Layout from "./components/Layout.js";
import Login from "./pages/Login.js";
import Setup from "./pages/Setup.js";
import Placeholder from "./pages/Placeholder.js";

export default function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <Routes>
          <Route path="/login" element={<Login />} />
          <Route path="/setup" element={<Setup />} />

          <Route element={<ProtectedRoute />}>
            <Route element={<Layout />}>
              <Route index element={<Placeholder title="Runs" />} />
              <Route path="approvals" element={<Placeholder title="Approvals" />} />

              <Route element={<ProtectedRoute roles={["admin"]} />}>
                <Route path="tools" element={<Placeholder title="Tools" />} />
                <Route path="agents" element={<Placeholder title="Agents" />} />
                <Route path="policies" element={<Placeholder title="Policies" />} />
                <Route path="users" element={<Placeholder title="Users" />} />
              </Route>
            </Route>
          </Route>

          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </AuthProvider>
    </BrowserRouter>
  );
}
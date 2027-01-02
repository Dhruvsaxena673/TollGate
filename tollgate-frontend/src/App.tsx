import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";
import { AuthProvider } from "./context/AuthContext.js";
import ProtectedRoute from "./components/ProtectedRoute.js";
import Layout from "./components/Layout.js";
import Login from "./pages/Login.js";
import Setup from "./pages/Setup.js";
import Placeholder from "./pages/Placeholder.js";
import Runs from "./pages/Runs.js";
import Tools from "./pages/Tools.js";
import Agents from "./pages/Agents.js";
import Policies from "./pages/Policies.js";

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

              <Route path="runs/:id" element={<Placeholder title="Run detail" />} />

              <Route element={<ProtectedRoute roles={["admin"]} />}>
                <Route path="tools" element={<Tools />} />
                <Route path="agents" element={<Agents />} />
                <Route path="policies" element={<Policies />} />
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
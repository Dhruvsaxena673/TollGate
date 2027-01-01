import { NavLink, Outlet, useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext.js";

const linkClass = ({ isActive }: { isActive: boolean }) =>
  `rounded-md px-3 py-1.5 text-sm font-medium ${
    isActive ? "bg-indigo-600 text-white" : "text-slate-600 hover:bg-slate-100"
  }`;

export default function Layout() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const isAdmin = user?.role === "admin";

  return (
    <div className="min-h-screen bg-slate-50">
      <header className="border-b bg-white">
        <div className="mx-auto flex max-w-6xl items-center gap-2 px-4 py-3">
          <span className="mr-4 text-lg font-bold text-indigo-600">🚧 Tollgate</span>
          <nav className="flex flex-1 flex-wrap gap-1">
            <NavLink to="/" end className={linkClass}>Runs</NavLink>
            <NavLink to="/approvals" className={linkClass}>Approvals</NavLink>
            {isAdmin && (
              <>
                <NavLink to="/tools" className={linkClass}>Tools</NavLink>
                <NavLink to="/agents" className={linkClass}>Agents</NavLink>
                <NavLink to="/policies" className={linkClass}>Policies</NavLink>
                <NavLink to="/users" className={linkClass}>Users</NavLink>
              </>
            )}
          </nav>
          <span className="text-sm text-slate-500">
            {user?.fullName} ({user?.role})
          </span>
          <button
            onClick={async () => { await logout(); navigate("/login"); }}
            className="rounded-md border px-3 py-1.5 text-sm hover:bg-slate-100"
          >
            Logout
          </button>
        </div>
      </header>
      <main className="mx-auto max-w-6xl px-4 py-6">
        <Outlet />
      </main>
    </div>
  );
}
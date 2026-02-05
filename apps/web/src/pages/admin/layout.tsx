import { useLocation, Link } from "wouter-preact";
import { useAuth } from "../../hooks/use-auth";
import type { ComponentChildren } from "preact";

interface AdminLayoutProps {
  children: ComponentChildren;
}

const NAV_ITEMS = [
  { path: "/admin", label: "Dashboard", icon: "~" },
  { path: "/admin/users", label: "Users", icon: ">" },
  { path: "/admin/items", label: "Items", icon: "#" },
  { path: "/admin/ai", label: "AI Chat", icon: "*" },
  { path: "/admin/settings", label: "Settings", icon: "@" },
];

export function AdminLayout({ children }: AdminLayoutProps) {
  const { user, logout } = useAuth();
  const [location, setLocation] = useLocation();

  const handleLogout = () => {
    logout();
    setLocation("/login");
  };

  return (
    <div class="admin-layout">
      <aside class="sidebar">
        <div class="sidebar-header">
          <Link href="/" class="sidebar-brand">Kickstart</Link>
          <span class="sidebar-badge">Admin</span>
        </div>

        <nav class="sidebar-nav">
          {NAV_ITEMS.map((item) => (
            <Link
              key={item.path}
              href={item.path}
              class={`sidebar-link ${location === item.path ? "active" : ""}`}
            >
              <span class="sidebar-icon">{item.icon}</span>
              {item.label}
            </Link>
          ))}
        </nav>

        <div class="sidebar-footer">
          <div class="sidebar-user">
            <span>{user?.name}</span>
            <small>{user?.email}</small>
          </div>
          <button class="btn btn-ghost btn-sm" onClick={handleLogout}>
            Logout
          </button>
        </div>
      </aside>

      <main class="admin-main">
        {children}
      </main>
    </div>
  );
}

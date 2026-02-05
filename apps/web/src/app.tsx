import { Route, Switch } from "wouter-preact";
import { AuthContext, useAuthProvider } from "./hooks/use-auth";
import { AuthGuard } from "./components/guards/auth-guard";
import { AdminLayout } from "./pages/admin/layout";
import { LandingPage } from "./pages/landing";
import { LoginPage } from "./pages/login";
import { DashboardPage } from "./pages/admin/dashboard";
import { UsersPage } from "./pages/admin/users";
import { ItemsPage } from "./pages/admin/items";
import { SettingsPage } from "./pages/admin/settings";
import { AiChatPage } from "./pages/admin/ai-chat";

function AdminPage({ component: Component }: { component: () => preact.JSX.Element }) {
  return (
    <AuthGuard requireAdmin>
      <AdminLayout>
        <Component />
      </AdminLayout>
    </AuthGuard>
  );
}

export function App() {
  const auth = useAuthProvider();

  return (
    <AuthContext.Provider value={auth}>
      <Switch>
        {/* Public routes */}
        <Route path="/" component={LandingPage} />
        <Route path="/login" component={LoginPage} />

        {/* Admin routes — each one gets the layout + auth guard */}
        <Route path="/admin">
          <AdminPage component={DashboardPage} />
        </Route>
        <Route path="/admin/users">
          <AdminPage component={UsersPage} />
        </Route>
        <Route path="/admin/items">
          <AdminPage component={ItemsPage} />
        </Route>
        <Route path="/admin/settings">
          <AdminPage component={SettingsPage} />
        </Route>
        <Route path="/admin/ai">
          <AdminPage component={AiChatPage} />
        </Route>

        {/* 404 */}
        <Route>
          <div class="page" style={{ textAlign: "center", paddingTop: "4rem" }}>
            <h1>404</h1>
            <p>Page not found.</p>
            <a href="/">Go home</a>
          </div>
        </Route>
      </Switch>
    </AuthContext.Provider>
  );
}

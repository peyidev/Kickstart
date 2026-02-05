import { useApi } from "../../hooks/use-api";
import { Card } from "../../components/ui/card";

interface Stats {
  userCount: number;
  itemCount: number;
  recentUsers: Array<{ id: number; name: string; email: string; createdAt: string }>;
}

export function DashboardPage() {
  const { data, loading, error } = useApi<Stats>("/api/admin/stats");

  if (loading) return <div class="page-loading">Loading dashboard...</div>;
  if (error) return <div class="alert alert-error">{error}</div>;

  return (
    <div class="page">
      <h1 class="page-title">Dashboard</h1>

      <div class="stats-grid">
        <Card class="stat-card">
          <div class="stat-value">{data?.userCount ?? 0}</div>
          <div class="stat-label">Total Users</div>
        </Card>
        <Card class="stat-card">
          <div class="stat-value">{data?.itemCount ?? 0}</div>
          <div class="stat-label">Total Items</div>
        </Card>
      </div>

      <Card title="Recent Users" class="mt-2">
        {data?.recentUsers && data.recentUsers.length > 0 ? (
          <table class="table">
            <thead>
              <tr>
                <th>Name</th>
                <th>Email</th>
                <th>Joined</th>
              </tr>
            </thead>
            <tbody>
              {data.recentUsers.map((u) => (
                <tr key={u.id}>
                  <td>{u.name}</td>
                  <td>{u.email}</td>
                  <td>{new Date(u.createdAt).toLocaleDateString()}</td>
                </tr>
              ))}
            </tbody>
          </table>
        ) : (
          <p>No users yet.</p>
        )}
      </Card>
    </div>
  );
}

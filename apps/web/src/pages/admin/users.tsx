import { useState } from "preact/hooks";
import { useApi } from "../../hooks/use-api";
import { Card } from "../../components/ui/card";
import { Button } from "../../components/ui/button";
import { api } from "../../lib/api";
import type { User } from "@kickstart/shared";

interface UsersResponse {
  // useApi unwraps .data already, but the paginated response has data + pagination at top level
}

export function UsersPage() {
  const { data, loading, error, refetch } = useApi<User[]>("/api/admin/users");
  const [deleting, setDeleting] = useState<number | null>(null);

  const handleDelete = async (id: number) => {
    if (!confirm("Are you sure you want to delete this user?")) return;
    setDeleting(id);
    try {
      await api.delete(`/admin/users/${id}`);
      refetch();
    } catch (err: unknown) {
      alert(err instanceof Error ? err.message : "Failed to delete user");
    } finally {
      setDeleting(null);
    }
  };

  if (loading) return <div class="page-loading">Loading users...</div>;
  if (error) return <div class="alert alert-error">{error}</div>;

  return (
    <div class="page">
      <div class="page-header">
        <h1 class="page-title">Users</h1>
      </div>

      <Card>
        <table class="table">
          <thead>
            <tr>
              <th>ID</th>
              <th>Name</th>
              <th>Email</th>
              <th>Role</th>
              <th>Joined</th>
              <th>Actions</th>
            </tr>
          </thead>
          <tbody>
            {data && data.length > 0 ? (
              data.map((user) => (
                <tr key={user.id}>
                  <td>{user.id}</td>
                  <td>{user.name}</td>
                  <td>{user.email}</td>
                  <td>
                    <span class={`badge badge-${user.role}`}>{user.role}</span>
                  </td>
                  <td>{new Date(user.createdAt).toLocaleDateString()}</td>
                  <td>
                    <Button
                      variant="danger"
                      size="sm"
                      loading={deleting === user.id}
                      onClick={() => handleDelete(user.id)}
                    >
                      Delete
                    </Button>
                  </td>
                </tr>
              ))
            ) : (
              <tr>
                <td colSpan={6}>No users found.</td>
              </tr>
            )}
          </tbody>
        </table>
      </Card>
    </div>
  );
}

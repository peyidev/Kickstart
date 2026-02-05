import { useState } from "preact/hooks";
import { useApi } from "../../hooks/use-api";
import { Card } from "../../components/ui/card";
import { Button } from "../../components/ui/button";
import { Input } from "../../components/ui/input";
import { api } from "../../lib/api";

interface Item {
  id: number;
  title: string;
  description: string | null;
  status: string;
  createdAt: string;
  user: { name: string; email: string };
}

export function ItemsPage() {
  const { data, loading, error, refetch } = useApi<Item[]>("/api/admin/items");
  const [showForm, setShowForm] = useState(false);
  const [creating, setCreating] = useState(false);
  const [newItem, setNewItem] = useState({ title: "", description: "" });

  const handleCreate = async (e: Event) => {
    e.preventDefault();
    setCreating(true);
    try {
      await api.post("/api/admin/items", newItem);
      setNewItem({ title: "", description: "" });
      setShowForm(false);
      refetch();
    } catch (err: unknown) {
      alert(err instanceof Error ? err.message : "Failed to create item");
    } finally {
      setCreating(false);
    }
  };

  const handleDelete = async (id: number) => {
    if (!confirm("Delete this item?")) return;
    try {
      await api.delete(`/admin/items/${id}`);
      refetch();
    } catch (err: unknown) {
      alert(err instanceof Error ? err.message : "Failed to delete item");
    }
  };

  if (loading) return <div class="page-loading">Loading items...</div>;
  if (error) return <div class="alert alert-error">{error}</div>;

  return (
    <div class="page">
      <div class="page-header">
        <h1 class="page-title">Items</h1>
        <Button onClick={() => setShowForm(!showForm)}>
          {showForm ? "Cancel" : "+ New Item"}
        </Button>
      </div>

      {showForm && (
        <Card class="mb-2">
          <form onSubmit={handleCreate}>
            <Input
              label="Title"
              id="title"
              value={newItem.title}
              onInput={(e) => setNewItem({ ...newItem, title: (e.target as HTMLInputElement).value })}
              required
            />
            <Input
              label="Description"
              id="description"
              value={newItem.description}
              onInput={(e) => setNewItem({ ...newItem, description: (e.target as HTMLInputElement).value })}
            />
            <Button type="submit" loading={creating} style={{ marginTop: "0.5rem" }}>
              Create Item
            </Button>
          </form>
        </Card>
      )}

      <Card>
        <table class="table">
          <thead>
            <tr>
              <th>ID</th>
              <th>Title</th>
              <th>Status</th>
              <th>Created By</th>
              <th>Created</th>
              <th>Actions</th>
            </tr>
          </thead>
          <tbody>
            {data && data.length > 0 ? (
              data.map((item) => (
                <tr key={item.id}>
                  <td>{item.id}</td>
                  <td>{item.title}</td>
                  <td><span class={`badge badge-${item.status}`}>{item.status}</span></td>
                  <td>{item.user.name}</td>
                  <td>{new Date(item.createdAt).toLocaleDateString()}</td>
                  <td>
                    <Button variant="danger" size="sm" onClick={() => handleDelete(item.id)}>
                      Delete
                    </Button>
                  </td>
                </tr>
              ))
            ) : (
              <tr>
                <td colSpan={6}>No items yet. Create one above!</td>
              </tr>
            )}
          </tbody>
        </table>
      </Card>
    </div>
  );
}

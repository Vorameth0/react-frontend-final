import { useState } from "react";

export function BookDetail({ book, user, apiUrl, onUpdated, onDeleted }) {
  const [editing, setEditing] = useState(false);
  const [title, setTitle] = useState(book?.title || "");
  const [author, setAuthor] = useState(book?.author || "");
  const [quantity, setQuantity] = useState(book?.quantity ?? "");
  const [location, setLocation] = useState(book?.location || "");
  const [loading, setLoading] = useState(false);

  const headers = {
    "Content-Type": "application/json",
  };

  if (user?.token) {
    headers.Authorization = `Bearer ${user.token}`;
  }

  async function handleUpdate() {
    setLoading(true);
    try {
      const res = await fetch(`${apiUrl}/api/books/${book._id}`, {
        method: "PATCH",
        headers,
        credentials: "include",
        body: JSON.stringify({
          title,
          author,
          quantity: Number(quantity),
          location,
        }),
      });

      if (!res.ok) {
        throw new Error("Update failed");
      }

      setEditing(false);
      onUpdated?.();
    } catch (err) {
      alert(err.message);
    } finally {
      setLoading(false);
    }
  }

  async function handleDelete() {
    const ok = window.confirm("Delete this book?");
    if (!ok) return;

    setLoading(true);
    try {
      const res = await fetch(`${apiUrl}/api/books/${book._id}`, {
        method: "DELETE",
        headers,
        credentials: "include",
      });

      if (!res.ok) {
        throw new Error("Delete failed");
      }

      onDeleted?.();
    } catch (err) {
      alert(err.message);
    } finally {
      setLoading(false);
    }
  }

  return (
    <div style={{ marginTop: "10px", marginBottom: "10px" }}>
      {!editing ? (
        <>
          <button onClick={() => setEditing(true)} disabled={loading}>
            Edit
          </button>
          {book?.status !== "DELETED" && (
            <button onClick={handleDelete} disabled={loading} style={{ marginLeft: "8px" }}>
              Delete
            </button>
          )}
        </>
      ) : (
        <div style={{ marginTop: "10px" }}>
          <div>
            <input
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Title"
            />
          </div>
          <div>
            <input
              value={author}
              onChange={(e) => setAuthor(e.target.value)}
              placeholder="Author"
            />
          </div>
          <div>
            <input
              value={quantity}
              onChange={(e) => setQuantity(e.target.value)}
              placeholder="Quantity"
              type="number"
            />
          </div>
          <div>
            <input
              value={location}
              onChange={(e) => setLocation(e.target.value)}
              placeholder="Location"
            />
          </div>

          <button onClick={handleUpdate} disabled={loading}>
            Save
          </button>
          <button
            onClick={() => setEditing(false)}
            disabled={loading}
            style={{ marginLeft: "8px" }}
          >
            Cancel
          </button>
        </div>
      )}
    </div>
  );
}
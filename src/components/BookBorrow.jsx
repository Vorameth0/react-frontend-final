import { useEffect, useState } from "react";

export default function BookBorrow({ books = [], onRefreshBooks }) {
  const API_URL = import.meta.env.VITE_API_URL;

  const [user, setUser] = useState(() => {
    try {
      return JSON.parse(localStorage.getItem("session")) || {};
    } catch {
      return {};
    }
  });

  const [requests, setRequests] = useState([]);
  const [targetDates, setTargetDates] = useState({});
  const [loading, setLoading] = useState(false);

  const headers = {
    "Content-Type": "application/json",
  };

  if (user?.token) {
    headers.Authorization = `Bearer ${user.token}`;
  }

  async function loadRequests() {
    setLoading(true);
    try {
      const res = await fetch(`${API_URL}/api/borrow`, {
        method: "GET",
        headers,
        credentials: "include",
      });

      const data = await res.json().catch(() => []);

      if (!res.ok) {
        throw new Error(data?.message || "Cannot load borrow requests");
      }

      setRequests(Array.isArray(data) ? data : data?.items || []);
    } catch (err) {
      console.error(err);
      setRequests([]);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadRequests();
  }, []);

  async function handleBorrow(bookId) {
    const targetDate = targetDates[bookId];
    if (!targetDate) {
      alert("Please select target date");
      return;
    }

    try {
      const res = await fetch(`${API_URL}/api/borrow`, {
        method: "POST",
        headers,
        credentials: "include",
        body: JSON.stringify({
          bookId,
          targetDate,
        }),
      });

      const data = await res.json().catch(() => null);

      if (!res.ok) {
        throw new Error(data?.message || "Borrow request failed");
      }

      await loadRequests();
      onRefreshBooks?.();
      alert("Borrow request created");
    } catch (err) {
      alert(err.message);
    }
  }

  async function updateRequestStatus(requestId, status) {
    try {
      const res = await fetch(`${API_URL}/api/borrow/${requestId}`, {
        method: "PATCH",
        headers,
        credentials: "include",
        body: JSON.stringify({ status }),
      });

      const data = await res.json().catch(() => null);

      if (!res.ok) {
        throw new Error(data?.message || "Status update failed");
      }

      await loadRequests();
      onRefreshBooks?.();
    } catch (err) {
      alert(err.message);
    }
  }

  const visibleBooks =
    user?.role === "ADMIN"
      ? books
      : books.filter((b) => (b?.status || "ACTIVE") !== "DELETED");

  const visibleRequests =
    user?.role === "ADMIN"
      ? requests
      : requests.filter((r) => {
          const reqUserId =
            r?.userId?._id || r?.userId || r?.user?._id || r?.user?.id;
          const currentUserId = user?._id || user?.id;
          return currentUserId ? String(reqUserId) === String(currentUserId) : true;
        });

  return (
    <div style={{ marginTop: "32px" }}>
      {user?.role === "USER" && (
        <div style={{ marginBottom: "32px" }}>
          <h2>Borrow Book</h2>
          {visibleBooks.length === 0 ? (
            <div>No books available</div>
          ) : (
            visibleBooks.map((book) => {
              if ((book?.status || "ACTIVE") === "DELETED") return null;

              return (
                <div
                  key={book._id}
                  style={{
                    borderBottom: "1px solid #ddd",
                    paddingBottom: "12px",
                    marginBottom: "12px",
                  }}
                >
                  <div>
                    <strong>{book.title}</strong> - {book.author}
                  </div>
                  <div>Quantity: {book.quantity ?? "-"}</div>
                  <div>Location: {book.location || "-"}</div>
                  <div>Status: {book.status || "ACTIVE"}</div>

                  <input
                    type="date"
                    value={targetDates[book._id] || ""}
                    onChange={(e) =>
                      setTargetDates((prev) => ({
                        ...prev,
                        [book._id]: e.target.value,
                      }))
                    }
                  />
                  <button
                    style={{ marginLeft: "8px" }}
                    onClick={() => handleBorrow(book._id)}
                  >
                    Borrow
                  </button>
                </div>
              );
            })
          )}
        </div>
      )}

      <div>
        <h2>Borrow Requests</h2>

        <button onClick={loadRequests} disabled={loading}>
          {loading ? "Refreshing..." : "Refresh Requests"}
        </button>

        <div style={{ marginTop: "16px" }}>
          {visibleRequests.length === 0 ? (
            <div>No borrow requests</div>
          ) : (
            visibleRequests.map((req) => (
              <div
                key={req._id}
                style={{
                  borderBottom: "1px solid #ddd",
                  paddingBottom: "16px",
                  marginBottom: "16px",
                }}
              >
                <div>Request ID: {req._id}</div>
                <div>Book ID: {req?.bookId?._id || req?.bookId}</div>
                <div>User ID: {req?.userId?._id || req?.userId}</div>
                <div>
                  Target Date:{" "}
                  {req?.targetDate
                    ? String(req.targetDate).slice(0, 10)
                    : "-"}
                </div>
                <div>Status: {req?.requestStatus || req?.status || "INIT"}</div>

                {user?.role === "ADMIN" && (
                  <div style={{ marginTop: "10px" }}>
                    <button
                      onClick={() =>
                        updateRequestStatus(req._id, "ACCEPTED")
                      }
                    >
                      Accept
                    </button>
                    <button
                      style={{ marginLeft: "8px" }}
                      onClick={() =>
                        updateRequestStatus(req._id, "CANCEL-ADMIN")
                      }
                    >
                      Cancel by Admin
                    </button>
                    <button
                      style={{ marginLeft: "8px" }}
                      onClick={() =>
                        updateRequestStatus(
                          req._id,
                          "CLOSE-NO-AVAILABLE-BOOK"
                        )
                      }
                    >
                      Close No Available Book
                    </button>
                  </div>
                )}
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
}
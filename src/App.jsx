import { useEffect, useMemo, useState } from "react";

const API = "http://localhost:3000/api";

const emptyBookForm = {
  title: "",
  author: "",
  quantity: "",
  location: ""
};

const emptyLoginForm = {
  email: "",
  password: ""
};

function App() {
  const [token, setToken] = useState(localStorage.getItem("token") || "");
  const [role, setRole] = useState(localStorage.getItem("role") || "");
  const [userId, setUserId] = useState(localStorage.getItem("userId") || "");
  const [loginForm, setLoginForm] = useState(emptyLoginForm);
  const [books, setBooks] = useState([]);
  const [requests, setRequests] = useState([]);
  const [bookForm, setBookForm] = useState(emptyBookForm);
  const [editingBookId, setEditingBookId] = useState("");
  const [searchTitle, setSearchTitle] = useState("");
  const [searchAuthor, setSearchAuthor] = useState("");
  const [targetDates, setTargetDates] = useState({});
  const [message, setMessage] = useState("");
  const [loadingBooks, setLoadingBooks] = useState(false);
  const [loadingRequests, setLoadingRequests] = useState(false);

  const isLoggedIn = !!token;
  const isAdmin = role === "ADMIN";
  const isUser = role === "USER";

  const authHeaders = useMemo(() => {
    if (!token) return {};
    return {
      Authorization: `Bearer ${token}`
    };
  }, [token]);

  function getId(v) {
    if (!v) return "";
    if (typeof v === "string") return v;
    if (typeof v === "object") return v._id || v.id || "";
    return String(v);
  }

  function getStatus(r) {
    return r?.requestStatus || r?.status || "INIT";
  }

  async function handleResponse(res) {
    const text = await res.text();
    let data = {};
    try {
      data = text ? JSON.parse(text) : {};
    } catch {}

    if (!res.ok) {
      throw new Error(data.error || data.message || `HTTP ${res.status}`);
    }

    return data;
  }

  async function login() {
    try {
      setMessage("");

      const res = await fetch(`${API}/user/login`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(loginForm)
      });

      const data = await handleResponse(res);

      console.log("LOGIN RESPONSE:", data);

      const nextToken = data?.token || "";
      const nextRole = data?.role || data?.user?.role || "";
      const nextUserId =
        data?.userId ||
        data?.user?._id ||
        data?.user?.id ||
        data?._id ||
        "";

      setToken(nextToken);
      setRole(nextRole);
      setUserId(nextUserId);

      localStorage.setItem("token", nextToken);
      localStorage.setItem("role", nextRole);
      localStorage.setItem("userId", nextUserId);

      setLoginForm(emptyLoginForm);
      setMessage(`Login success: ${nextRole}`);
    } catch (error) {
      setMessage(error.message);
    }
  }

  async function logout() {
    try {
      if (token) {
        await fetch(`${API}/user/logout`, {
          method: "POST",
          headers: authHeaders
        });
      }
    } catch {}

    setToken("");
    setRole("");
    setUserId("");
    setBooks([]);
    setRequests([]);
    localStorage.clear();
  }

  async function fetchBooks() {
    if (!token) return;

    try {
      setLoadingBooks(true);

      const params = new URLSearchParams();
      if (searchTitle) params.set("title", searchTitle);
      if (searchAuthor) params.set("author", searchAuthor);

      const url = params.toString()
        ? `${API}/books?${params}`
        : `${API}/books`;

      const res = await fetch(url, {
        headers: authHeaders
      });

      const data = await handleResponse(res);
      setBooks(Array.isArray(data) ? data : []);
    } catch (e) {
      setMessage(e.message);
    } finally {
      setLoadingBooks(false);
    }
  }

  async function fetchRequests() {
    if (!token) return;

    try {
      setLoadingRequests(true);

      const res = await fetch(`${API}/borrow`, {
        headers: authHeaders
      });

      const data = await handleResponse(res);
      setRequests(Array.isArray(data) ? data : []);
    } catch (e) {
      setMessage(e.message);
    } finally {
      setLoadingRequests(false);
    }
  }

  useEffect(() => {
    if (token) {
      fetchBooks();
      fetchRequests();
    }
  }, [token]);

  async function createBorrowRequest(bookId) {
    try {
      const targetDate = targetDates[bookId] || "";

      if (!targetDate) {
        alert("Please select target date");
        return;
      }

      console.log("BORROW PAYLOAD:", { bookId, targetDate });

      const res = await fetch(`${API}/borrow`, {
        method: "POST",
        headers: {
          ...authHeaders,
          "Content-Type": "application/json"
        },
        body: JSON.stringify({ bookId, targetDate })
      });

      const data = await handleResponse(res);
      console.log("BORROW RESPONSE:", data);

      alert("Borrow request created");

      setTargetDates((p) => ({ ...p, [bookId]: "" }));

      fetchRequests();
    } catch (e) {
      console.error("BORROW ERROR:", e);
      alert(e.message);
    }
  }

  async function updateRequestStatus(id, status) {
    try {
      const res = await fetch(`${API}/borrow/${id}`, {
        method: "PATCH",
        headers: {
          ...authHeaders,
          "Content-Type": "application/json"
        },
        body: JSON.stringify({ status })
      });

      await handleResponse(res);

      fetchRequests();
    } catch (e) {
      alert(e.message);
    }
  }

  const visibleBooks = isAdmin
    ? books
    : books.filter((b) => b.status !== "DELETED");

  const visibleRequests = isAdmin
  ? requests
  : requests.filter((r) => String(r.userId) === String(userId));

  return (
    <div style={{ padding: 30, maxWidth: 1000, margin: "0 auto" }}>
      <h1>Library System</h1>

      {!isLoggedIn ? (
        <>
          <h2>Login</h2>

          <input
            placeholder="email"
            value={loginForm.email}
            onChange={(e) =>
              setLoginForm((p) => ({ ...p, email: e.target.value }))
            }
          />

          <input
            type="password"
            placeholder="password"
            value={loginForm.password}
            onChange={(e) =>
              setLoginForm((p) => ({ ...p, password: e.target.value }))
            }
          />

          <button onClick={login}>Login</button>
        </>
      ) : (
        <>
          <div style={{ marginBottom: 20 }}>
            <b>Current Role: {role}</b>
            <button onClick={logout}>Logout</button>
            <button onClick={fetchBooks}>Refresh Books</button>
            <button onClick={fetchRequests}>Refresh Requests</button>
          </div>

          <h2>Search Books</h2>

          <input
            placeholder="Search by title"
            value={searchTitle}
            onChange={(e) => setSearchTitle(e.target.value)}
          />

          <input
            placeholder="Search by author"
            value={searchAuthor}
            onChange={(e) => setSearchAuthor(e.target.value)}
          />

          <button onClick={fetchBooks}>Search</button>

          <h2>Book List</h2>

          {visibleBooks.map((book) => (
            <div key={book._id} style={{ borderBottom: "1px solid #ccc" }}>
              <b>{book.title}</b> - {book.author}
              <div>Quantity: {book.quantity}</div>
              <div>Location: {book.location}</div>
              <div>Status: {book.status}</div>

              {isUser && book.status !== "DELETED" && (
                <>
                  <input
                    type="date"
                    value={targetDates[book._id] || ""}
                    onChange={(e) =>
                      setTargetDates((p) => ({
                        ...p,
                        [book._id]: e.target.value
                      }))
                    }
                  />
                  <button onClick={() => createBorrowRequest(book._id)}>
                    Request Borrow
                  </button>
                </>
              )}
            </div>
          ))}

          <h2>Borrow Requests</h2>

          {visibleRequests.map((r) => (
            <div key={r._id} style={{ borderBottom: "1px solid #ccc" }}>
              <div>Request ID: {r._id}</div>
              <div>Book ID: {getId(r.bookId)}</div>
              <div>User ID: {getId(r.userId)}</div>
              <div>Target Date: {r.targetDate}</div>
              <div>Status: {getStatus(r)}</div>

              {isAdmin && (
                <>
                  <button onClick={() => updateRequestStatus(r._id, "ACCEPTED")}>
                    Accept
                  </button>

                  <button
                    onClick={() =>
                      updateRequestStatus(r._id, "CANCEL-ADMIN")
                    }
                  >
                    Cancel by Admin
                  </button>

                  <button
                    onClick={() =>
                      updateRequestStatus(
                        r._id,
                        "CLOSE-NO-AVAILABLE-BOOK"
                      )
                    }
                  >
                    Close No Available Book
                  </button>
                </>
              )}
            </div>
          ))}
        </>
      )}

      {message && <p>{message}</p>}
    </div>
  );
}

export default App;
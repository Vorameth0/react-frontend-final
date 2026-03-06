import { useEffect, useMemo, useState } from "react";
import { useUser } from "../contexts/UserProvider";
import { BookDetail } from "./BookDetail";
import BookBorrow from "./BookBorrow";

export default function Books() {
  const { user, API_URL, logout } = useUser();

  const [books, setBooks] = useState([]);
  const [filteredBooks, setFilteredBooks] = useState([]);

  const [titleSearch, setTitleSearch] = useState("");
  const [authorSearch, setAuthorSearch] = useState("");

  const [newTitle, setNewTitle] = useState("");
  const [newAuthor, setNewAuthor] = useState("");
  const [newQuantity, setNewQuantity] = useState("");
  const [newLocation, setNewLocation] = useState("");

  const [loading, setLoading] = useState(false);

  const headers = useMemo(() => {
    const h = {
      "Content-Type": "application/json",
    };

    if (user?.token) {
      h.Authorization = `Bearer ${user.token}`;
    }

    return h;
  }, [user]);

  async function loadBooks() {
    setLoading(true);
    try {
      const params = new URLSearchParams();
      if (titleSearch.trim()) params.append("title", titleSearch.trim());
      if (authorSearch.trim()) params.append("author", authorSearch.trim());

      const url = `${API_URL}/api/books${
        params.toString() ? `?${params.toString()}` : ""
      }`;

      const res = await fetch(url, {
        method: "GET",
        headers,
        credentials: "include",
      });

      const data = await res.json().catch(() => []);

      if (!res.ok) {
        throw new Error(data?.message || "Cannot load books");
      }

      const items = Array.isArray(data) ? data : data?.items || [];
      setBooks(items);
      setFilteredBooks(items);
    } catch (err) {
      console.error(err);
      setBooks([]);
      setFilteredBooks([]);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadBooks();
  }, []);

  async function handleCreate() {
    try {
      const res = await fetch(`${API_URL}/api/books`, {
        method: "POST",
        headers,
        credentials: "include",
        body: JSON.stringify({
          title: newTitle,
          author: newAuthor,
          quantity: Number(newQuantity),
          location: newLocation,
        }),
      });

      const data = await res.json().catch(() => null);

      if (!res.ok) {
        throw new Error(data?.message || "Create failed");
      }

      setNewTitle("");
      setNewAuthor("");
      setNewQuantity("");
      setNewLocation("");
      await loadBooks();
    } catch (err) {
      alert(err.message);
    }
  }

  function handleSearch() {
    let result = [...books];

    if (titleSearch.trim()) {
      result = result.filter((b) =>
        String(b?.title || "")
          .toLowerCase()
          .includes(titleSearch.toLowerCase())
      );
    }

    if (authorSearch.trim()) {
      result = result.filter((b) =>
        String(b?.author || "")
          .toLowerCase()
          .includes(authorSearch.toLowerCase())
      );
    }

    setFilteredBooks(result);
  }

  function handleClear() {
    setTitleSearch("");
    setAuthorSearch("");
    setFilteredBooks(books);
  }

  const visibleBooks =
    user?.role === "ADMIN"
      ? filteredBooks
      : filteredBooks.filter((b) => (b?.status || "ACTIVE") !== "DELETED");

  return (
    <div style={{ padding: "32px" }}>
      <h1>Library System</h1>

      <div style={{ marginBottom: "24px" }}>
        <strong>Current Role: {user?.role || "-"}</strong>
        <button style={{ marginLeft: "10px" }} onClick={logout}>
          Logout
        </button>
        <button style={{ marginLeft: "10px" }} onClick={loadBooks}>
          Refresh Books
        </button>
      </div>

      <div style={{ marginBottom: "24px" }}>
        <h2>Search Books</h2>
        <input
          placeholder="Search by title"
          value={titleSearch}
          onChange={(e) => setTitleSearch(e.target.value)}
        />
        <input
          placeholder="Search by author"
          value={authorSearch}
          onChange={(e) => setAuthorSearch(e.target.value)}
          style={{ marginLeft: "8px" }}
        />
        <button style={{ marginLeft: "8px" }} onClick={handleSearch}>
          Search
        </button>
        <button style={{ marginLeft: "8px" }} onClick={handleClear}>
          Clear
        </button>
      </div>

      {user?.role === "ADMIN" && (
        <div style={{ marginBottom: "24px" }}>
          <h2>Add Book</h2>
          <input
            placeholder="Title"
            value={newTitle}
            onChange={(e) => setNewTitle(e.target.value)}
          />
          <input
            placeholder="Author"
            value={newAuthor}
            onChange={(e) => setNewAuthor(e.target.value)}
            style={{ marginLeft: "8px" }}
          />
          <input
            placeholder="Quantity"
            type="number"
            value={newQuantity}
            onChange={(e) => setNewQuantity(e.target.value)}
            style={{ marginLeft: "8px" }}
          />
          <input
            placeholder="Location"
            value={newLocation}
            onChange={(e) => setNewLocation(e.target.value)}
            style={{ marginLeft: "8px" }}
          />
          <button style={{ marginLeft: "8px" }} onClick={handleCreate}>
            Add Book
          </button>
        </div>
      )}

      <div style={{ marginBottom: "24px" }}>
        <h2>Book List</h2>

        {loading ? (
          <div>Loading...</div>
        ) : visibleBooks.length === 0 ? (
          <div>No books found</div>
        ) : (
          visibleBooks.map((book) => (
            <div
              key={book._id}
              style={{
                borderBottom: "1px solid #ddd",
                marginBottom: "16px",
                paddingBottom: "16px",
              }}
            >
              <div>
                <strong>{book.title}</strong> - {book.author}
              </div>
              <div>Quantity: {book.quantity ?? "-"}</div>
              <div>Location: {book.location || "-"}</div>
              <div>Status: {book.status || "ACTIVE"}</div>

              {user?.role === "ADMIN" && (
                <BookDetail
                  book={book}
                  user={user}
                  apiUrl={API_URL}
                  onUpdated={loadBooks}
                  onDeleted={loadBooks}
                />
              )}
            </div>
          ))
        )}
      </div>

      <BookBorrow books={books} onRefreshBooks={loadBooks} />
    </div>
  );
}
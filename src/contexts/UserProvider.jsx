//UserProvider.jsx

import { useContext, useEffect, useState } from "react";
import { UserContext } from "./UserContext";

export function UserProvider({ children }) {
  const initialUser = {
    isLoggedIn: false,
    name: "",
    email: "",
    role: "",
    token: "",
  };

  const API_URL = import.meta.env.VITE_API_URL;

  const [user, setUser] = useState(() => {
    const saved = localStorage.getItem("session");
    if (saved) {
      try {
        return JSON.parse(saved);
      } catch {
        return initialUser;
      }
    }
    return initialUser;
  });

  useEffect(() => {
    localStorage.setItem("session", JSON.stringify(user));
  }, [user]);

  const login = async (email, password) => {
    try {
      const result = await fetch(`${API_URL}/api/user/login`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        credentials: "include",
        body: JSON.stringify({ email, password }),
      });

      const data = await result.json().catch(() => null);

      if (!result.ok) {
        setUser(initialUser);
        localStorage.setItem("session", JSON.stringify(initialUser));
        return false;
      }

      const loggedInUser = {
        isLoggedIn: true,
        name: data?.user?.name || data?.name || "",
        email: data?.user?.email || data?.email || email,
        role: data?.user?.role || data?.role || "",
        token: data?.token || "",
      };

      setUser(loggedInUser);
      localStorage.setItem("session", JSON.stringify(loggedInUser));
      return true;
    } catch (error) {
      console.error("Login error:", error);
      setUser(initialUser);
      localStorage.setItem("session", JSON.stringify(initialUser));
      return false;
    }
  };

  const logout = async () => {
    try {
      await fetch(`${API_URL}/api/user/logout`, {
        method: "POST",
        credentials: "include",
      });
    } catch (error) {
      console.error("Logout error:", error);
    }

    const newUser = {
      isLoggedIn: false,
      name: "",
      email: "",
      role: "",
      token: "",
    };

    setUser(newUser);
    localStorage.setItem("session", JSON.stringify(newUser));
  };

  return (
    <UserContext.Provider value={{ user, setUser, login, logout, API_URL }}>
      {children}
    </UserContext.Provider>
  );
}

export function useUser() {
  return useContext(UserContext);
}
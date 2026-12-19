import { createContext, useCallback, useContext, useEffect, useState } from "react";

const AuthContext = createContext(null);

async function parseJson(res) {
  try {
    return await res.json();
  } catch {
    return {};
  }
}

export function AuthProvider({ children, preview = false }) {
  const [user, setUser] = useState(null);
  const [accessToken, setAccessToken] = useState(null);
  const [isLoading, setIsLoading] = useState(true);

  const refreshSession = useCallback(async () => {
    const refreshRes = await fetch("/api/auth/refresh", {
      method: "POST",
      credentials: "include",
    });
    if (!refreshRes.ok) {
      setAccessToken(null);
      setUser(null);
      return null;
    }
    const refreshData = await parseJson(refreshRes);
    const token = refreshData?.data?.accessToken || null;
    if (!token) {
      setAccessToken(null);
      setUser(null);
      return null;
    }
    setAccessToken(token);
    return token;
  }, []);

  useEffect(() => {
    if (preview) {
      setIsLoading(false);
      return;
    }
    let active = true;

    async function restoreSession() {
      try {
        const token = await refreshSession();
        if (!token) return;

        const meRes = await fetch("/api/auth/me", {
          headers: { Authorization: `Bearer ${token}` },
          credentials: "include",
        });
        if (!meRes.ok) return;

        const meData = await parseJson(meRes);
        if (active && meData?.data) {
          setUser(meData.data);
        }
      } catch {
        // Backend may be offline or user has no active session
      } finally {
        if (active) setIsLoading(false);
      }
    }

    restoreSession();
    return () => {
      active = false;
    };
  }, [refreshSession, preview]);

  const authorizedFetch = useCallback(
    async (path, options = {}) => {
      let token = accessToken;
      const makeRequest = (authToken) => {
        const headers = { ...(options.headers || {}) };
        if (authToken) headers.Authorization = `Bearer ${authToken}`;
        if (options.body !== undefined && !headers["Content-Type"]) {
          headers["Content-Type"] = "application/json";
        }
        return fetch(path, {
          ...options,
          headers,
          credentials: "include",
        });
      };

      let res = await makeRequest(token);
      if (res.status === 401) {
        const newToken = await refreshSession();
        if (newToken) {
          res = await makeRequest(newToken);
        }
      }
      return res;
    },
    [accessToken, refreshSession]
  );

  const login = async (email, password) => {
    const res = await fetch("/api/auth/login", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      credentials: "include",
      body: JSON.stringify({ email, password }),
    });
    const data = await parseJson(res);

    if (!res.ok) {
      const msg =
        data?.errors?.[0] || data?.message || "Invalid email or password";
      throw new Error(msg);
    }

    setAccessToken(data.data.accessToken);
    setUser(data.data.user);
    return data.data.user;
  };

  const register = async (name, email, password, confirmPassword) => {
    const res = await fetch("/api/auth/register", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      credentials: "include",
      body: JSON.stringify({ name, email, password, confirmPassword }),
    });
    const data = await parseJson(res);

    if (!res.ok) {
      const msg =
        data?.errors?.[0] || data?.message || "Registration failed";
      throw new Error(msg);
    }

    return data.data;
  };

  const logout = async () => {
    try {
      await fetch("/api/auth/logout", {
        method: "POST",
        credentials: "include",
      });
    } finally {
      setAccessToken(null);
      setUser(null);
    }
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        setUser,
        accessToken,
        isAuthenticated: Boolean(user),
        isLoading,
        login,
        register,
        logout,
        authorizedFetch,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error("useAuth must be used within AuthProvider");
  }
  return ctx;
}

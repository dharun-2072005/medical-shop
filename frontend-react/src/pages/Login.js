import { useState } from "react";
import API from "../api";

export default function Login({ setAuth }) {
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const login = async () => {
    setError("");
    setLoading(true);

    try {
      const res = await API.post("/login", { username, password });

      localStorage.setItem("token", res.data.token);
      localStorage.setItem("role", res.data.role);
      localStorage.setItem("branch_id", res.data.branch_id);

      setAuth(true);
    } catch {
      setError("Invalid username or password");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div style={page}>
      <div style={card}>
        <h2 style={{ textAlign: "center" }}>Medical Shop Login</h2>

        {error && <p style={errorStyle}>{error}</p>}

        <input
          style={input}
          placeholder="Username"
          value={username}
          onChange={e => setUsername(e.target.value)}
        />

        <input
          style={input}
          type="password"
          placeholder="Password"
          value={password}
          onChange={e => setPassword(e.target.value)}
        />

        <button style={button} onClick={login} disabled={loading}>
          {loading ? "Logging in..." : "Login"}
        </button>

        <div style={hint}>
          <p><strong>Admin:</strong> admin / admin123</p>
          <p><strong>Employee:</strong> emp_a / 123</p>
        </div>
      </div>
    </div>
  );
}

/* ===== STYLES ===== */

const page = {
  height: "100vh",
  display: "flex",
  justifyContent: "center",
  alignItems: "center",
  background: "linear-gradient(135deg, #2563eb, #1e3a8a)"
};

const card = {
  width: 360,
  padding: 30,
  background: "#ffffff",
  borderRadius: 12,
  boxShadow: "0 20px 40px rgba(0,0,0,0.2)"
};

const input = {
  width: "100%",
  padding: 12,
  marginTop: 15,
  borderRadius: 6,
  border: "1px solid #cbd5f5",
  outline: "none",
  fontSize: 14
};

const button = {
  width: "100%",
  padding: 12,
  marginTop: 20,
  background: "#2563eb",
  color: "white",
  border: "none",
  borderRadius: 6,
  cursor: "pointer",
  fontSize: 16
};

const errorStyle = {
  color: "red",
  textAlign: "center",
  marginTop: 10
};

const hint = {
  marginTop: 20,
  fontSize: 12,
  color: "#475569",
  textAlign: "center"
};

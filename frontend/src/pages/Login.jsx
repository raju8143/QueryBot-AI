
import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { Database, Lock, User } from "lucide-react";
import API from "../services/api";
import { useAuth } from "../context/AuthContext";


function Login() {
  const navigate = useNavigate();
  const { login } = useAuth();

  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const handleSubmit = async (e) => {
    
    e.preventDefault();

    setError("");
    setLoading(true);

    try {
      const response = await API.post("/accounts/login/", {
        username,
        password,
      });

      const { access, refresh } = response.data;

      login(access, refresh);
      alert("Login successful!");

      navigate("/");

    } catch (err) {
      if (err.response) {
        setError(
          err.response.data.detail || "Invalid username or password."
        );
      } else {
        setError("Unable to connect to server.");
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="auth-container">
      <div className="auth-card">

        <div className="auth-logo">
          <Database size={32} />
        </div>

        <h1>Welcome Back</h1>
        <p>Login to continue using QueryBot AI</p>

        {error && (
          <p style={{ color: "#f87171" }}>{error}</p>
        )}

        <form onSubmit={handleSubmit}>

          <div className="auth-input-group">
            <label>Username</label>

            <div className="auth-input">
              <User size={18} />

              <input
                type="text"
                placeholder="Enter your username"
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                required
              />
            </div>
          </div>

          <div className="auth-input-group">
            <label>Password</label>

            <div className="auth-input">
              <Lock size={18} />

              <input
                type="password"
                placeholder="Enter your password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
              />
            </div>
          </div>

          <button
            type="submit"
            className="auth-button"
            disabled={loading}
          >
            {loading ? "Logging in..." : "Login"}
          </button>

        </form>

        <p className="auth-footer">
          Don't have an account? <Link to="/register">Register</Link>
        </p>

      </div>
    </div>
  );
}

export default Login;

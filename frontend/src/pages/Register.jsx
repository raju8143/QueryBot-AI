
import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { Database, User, Mail, Lock } from "lucide-react";
import API from "../services/api";

function Register() {
  const navigate = useNavigate();

  const [formData, setFormData] = useState({
    username: "",
    email: "",
    password: "",
    confirm_password: "",
  });

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const handleChange = (e) => {
    setFormData({
      ...formData,
      [e.target.name]: e.target.value,
    });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    setError("");
    setSuccess("");

    if (formData.password !== formData.confirm_password) {
      setError("Passwords do not match!");
      return;
    }

    try {
      setLoading(true);

      const response = await API.post("/accounts/register/", formData);

      setSuccess("Account created successfully!");

      console.log("Registration successful:", response.data);

      setTimeout(() => {
        navigate("/login");
      }, 1500);

    } catch (err) {
      const errorData = err.response?.data;

      if (errorData) {
        const messages = Object.entries(errorData)
          .map(([field, value]) => {
            return `${field}: ${
              Array.isArray(value) ? value.join(", ") : value
            }`;
          })
          .join(" | ");

        setError(messages);
      } else {
        setError("Unable to connect to server. Please try again.");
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

        <h1>Create Account</h1>
        <p>Join QueryBot AI and simplify your SQL queries</p>

        {error && <p style={{ color: "#f87171" }}>{error}</p>}
        {success && <p style={{ color: "#4ade80" }}>{success}</p>}

        <form onSubmit={handleSubmit}>

          <div className="auth-input-group">
            <label>Username</label>
            <div className="auth-input">
              <User size={18} />
              <input
                type="text"
                name="username"
                placeholder="Enter username"
                value={formData.username}
                onChange={handleChange}
                required
              />
            </div>
          </div>

          <div className="auth-input-group">
            <label>Email</label>
            <div className="auth-input">
              <Mail size={18} />
              <input
                type="email"
                name="email"
                placeholder="Enter email"
                value={formData.email}
                onChange={handleChange}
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
                name="password"
                placeholder="Create password"
                value={formData.password}
                onChange={handleChange}
                required
              />
            </div>
          </div>

          <div className="auth-input-group">
            <label>Confirm Password</label>
            <div className="auth-input">
              <Lock size={18} />
              <input
                type="password"
                name="confirm_password"
                placeholder="Confirm password"
                value={formData.confirm_password}
                onChange={handleChange}
                required
              />
            </div>
          </div>

          <button
            type="submit"
            className="auth-button"
            disabled={loading}
          >
            {loading ? "Creating Account..." : "Create Account"}
          </button>

        </form>

        <p className="auth-footer">
          Already have an account? <Link to="/login">Login</Link>
        </p>

      </div>
    </div>
  );
}

export default Register;

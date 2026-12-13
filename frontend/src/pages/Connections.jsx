
import { useEffect, useState } from "react";
import {
  Database,
  Plus,
  RefreshCw,
  Trash2,
  X
} from "lucide-react";
import API from "../services/api";

function Connections() {
  const [connections, setConnections] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [editingConnectionId, setEditingConnectionId] = useState(null);
  const [testingId, setTestingId] = useState(null);
  const [message, setMessage] = useState("");

  const [formData, setFormData] = useState({
    connection_name: "",
    database_type: "MYSQL",
    database_name: "",
    host: "localhost",
    port: "3306",
    username: "",
    password: ""
  });

  const fetchConnections = async () => {
    try {
      const response = await API.get("/connections/");
      setConnections(response.data);
    } catch (error) {
      console.error(error);
      setMessage("Failed to load connections.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchConnections();
  }, []);

  const handleChange = (e) => {
    setFormData({
      ...formData,
      [e.target.name]: e.target.value
    });
  };

  const handleSubmit = async (e) => {
  e.preventDefault();
  setMessage("");

  try {
    const data = {
      ...formData,
      port: Number(formData.port)
    };

    // Keep the existing password if the user leaves it blank.
    if (!data.password) {
      delete data.password;
    }

    if (editingConnectionId) {
      await API.patch(
        `/connections/${editingConnectionId}/`,
        data
      );

      setMessage("Connection updated successfully!");
    } else {
      await API.post("/connections/", data);

      setMessage("Connection added successfully!");
    }

    setFormData({
      connection_name: "",
      database_type: "MYSQL",
      database_name: "",
      host: "localhost",
      port: "3306",
      username: "",
      password: ""
    });

    setEditingConnectionId(null);
    setShowForm(false);

    fetchConnections();

  } catch (error) {
    console.error(error);

    setMessage(
      error.response?.data?.detail ||
      "Failed to save connection. Please check your details."
    );
  }
};
  const handleTest = async (id) => {
    setTestingId(id);
    setMessage("");

    try {
      const response = await API.post(`/connections/${id}/test/`);
      setMessage(
        response.data.message || "Connection test successful!"
      );
    } catch (error) {
      console.error(error);
      setMessage(
        error.response?.data?.detail ||
        "Connection test failed."
      );
    } finally {
      setTestingId(null);
    }
  };

  const handleEdit = (connection) => {
  setEditingConnectionId(connection.id);

  setFormData({
    connection_name: connection.connection_name,
    database_type: connection.database_type,
    database_name: connection.database_name,
    host: connection.host,
    port: String(connection.port),
    username: connection.username,
    password: ""
  });

  setShowForm(true);
  setMessage("");
};


  const handleDelete = async (id) => {
    const confirmed = window.confirm(
      "Are you sure you want to delete this connection?"
    );

    if (!confirmed) return;

    try {
      await API.delete(`/connections/${id}/`);
      setMessage("Connection deleted successfully!");
      fetchConnections();
    } catch (error) {
      console.error(error);
      setMessage("Failed to delete connection.");
    }
  };

  return (
    <div className="connections-page">

      <div className="connections-header">
        <div>
          <h1>Database Connections</h1>
          <p>Connect and manage your external databases.</p>
        </div>

        <button
          className="add-connection-btn"
          onClick={() => setShowForm(!showForm)}
        >
          <Plus size={18} />
          Add Connection
        </button>
      </div>

      {message && (
        <div className="connection-message">
          {message}
        </div>
      )}

      {showForm && (
        <div className="connection-form-card">
          <div className="connection-form-heading">
            <h2>
              {editingConnectionId
                ? "Edit Database Connection"
                : "New Database Connection"}
            </h2>

            <button
              className="close-form-btn"
              onClick={() => setShowForm(false)}
            >
              <X size={20} />
            </button>
          </div>

          <form onSubmit={handleSubmit}>
            <div className="connection-form-grid">

              <div className="connection-field">
                <label>Connection Name</label>
                <input
                  name="connection_name"
                  value={formData.connection_name}
                  onChange={handleChange}
                  placeholder="My Database"
                  required
                />
              </div>

              <div className="connection-field">
                <label>Database Type</label>
                <select
                  name="database_type"
                  value={formData.database_type}
                  onChange={handleChange}
                >
                  <option value="MYSQL">MySQL</option>
                </select>
              </div>

              <div className="connection-field">
                <label>Database Name</label>
                <input
                  name="database_name"
                  value={formData.database_name}
                  onChange={handleChange}
                  placeholder="company_db"
                  required
                />
              </div>

              <div className="connection-field">
                <label>Host</label>
                <input
                  name="host"
                  value={formData.host}
                  onChange={handleChange}
                  required
                />
              </div>

              <div className="connection-field">
                <label>Port</label>
                <input
                  name="port"
                  type="number"
                  value={formData.port}
                  onChange={handleChange}
                  required
                />
              </div>

              <div className="connection-field">
                <label>Username</label>
                <input
                  name="username"
                  value={formData.username}
                  onChange={handleChange}
                  required
                />
              </div>

              <div className="connection-field full-width">
                <label>Password</label>
                <input
                  name="password"
                  type="password"
                  value={formData.password}
                  onChange={handleChange}
                  placeholder={
                    editingConnectionId
                      ? "Leave blank to keep existing password"
                      : "Enter database password"
                  }
                  required={!editingConnectionId}
                />
              </div>

            </div>

            <button type="submit" className="save-connection-btn">
              {editingConnectionId ? "Update Connection" : "Save Connection"}
            </button>
          </form>
        </div>
      )}

      <div className="connections-list-heading">
        <h2>Your Connections</h2>
        <span>{connections.length} Connections</span>
      </div>

      {loading ? (
        <p className="connections-empty">Loading connections...</p>
      ) : connections.length === 0 ? (
        <div className="connections-empty">
          <Database size={40} />
          <h3>No database connections yet</h3>
          <p>Add your first database connection to get started.</p>
        </div>
      ) : (
        <div className="connections-grid">
          {connections.map((connection) => (
            <div className="connection-card" key={connection.id}>
              <div className="connection-card-top">
                <div className="connection-database-icon">
                  <Database size={23} />
                </div>

                <span className="connection-type">
                  {connection.database_type}
                </span>
              </div>

              <h3>{connection.connection_name}</h3>
              <p>{connection.database_name}</p>

              <div className="connection-details">
                <span>Host: {connection.host}</span>
                <span>Port: {connection.port}</span>
              </div>

              <div className="connection-card-actions">
                <button
                    className="edit-connection-btn"
                    onClick={() => handleEdit(connection)}
                  >
                    Edit
                  </button>
                <button
                  className="test-connection-btn"
                  onClick={() => handleTest(connection.id)}
                  disabled={testingId === connection.id}
                >
                  <RefreshCw size={15} />
                  {testingId === connection.id ? "Testing..." : "Test"}
                </button>

                <button
                  className="delete-connection-btn"
                  onClick={() => handleDelete(connection.id)}
                >
                  <Trash2 size={15} />
                  Delete
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

    </div>
  );
}

export default Connections;

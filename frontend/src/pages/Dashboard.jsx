
import { useEffect, useState } from "react";

import {
  Database,
  MessageSquare,
  History,
  Activity,
  ArrowUpRight,
  Sparkles,
  AlertCircle,
  CheckCircle,
  XCircle,
  Loader2
} from "lucide-react";

import { useNavigate } from "react-router-dom";
import API from "../services/api";

function Dashboard() {
  const navigate = useNavigate();

  const [connections, setConnections] = useState([]);
  const [history, setHistory] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  // Fetch dashboard data
  useEffect(() => {
    const fetchDashboardData = async () => {
      try {
        setLoading(true);
        setError("");

        const [connectionsResponse, historyResponse] =
          await Promise.all([
            API.get("/connections/"),
            API.get("/queries/history/")
          ]);

        const connectionData = Array.isArray(connectionsResponse.data)
          ? connectionsResponse.data
          : connectionsResponse.data.results || [];

        const historyData = historyResponse.data.history || [];

        setConnections(connectionData);
        setHistory(historyData);

      } catch (err) {
        console.error("Dashboard loading error:", err);

        setError(
          err.response?.data?.detail ||
          "Unable to load dashboard information."
        );

      } finally {
        setLoading(false);
      }
    };

    fetchDashboardData();
  }, []);

  // Calculate statistics
  const totalConnections = connections.length;

  const totalQueries = history.length;

  const successfulQueries = history.filter(
    (query) =>
      String(query.status).toUpperCase() === "SUCCESS"
  ).length;

  const failedQueries = history.filter(
    (query) =>
      String(query.status).toUpperCase() === "FAILED"
  ).length;

  const stats = [
    {
      title: "Database Connections",
      value: totalConnections,
      description: "Connected databases",
      icon: Database
    },
    {
      title: "Total Queries",
      value: totalQueries,
      description: "Queries executed",
      icon: MessageSquare
    },
    {
      title: "Successful Queries",
      value: successfulQueries,
      description: "Successfully completed",
      icon: Activity
    },
    {
      title: "Failed Queries",
      value: failedQueries,
      description: "Unsuccessful queries",
      icon: AlertCircle
    }
  ];

  // Format query date
  const formatDate = (dateValue) => {
    if (!dateValue) return "Date unavailable";

    const date = new Date(dateValue);

    if (Number.isNaN(date.getTime())) {
      return "Date unavailable";
    }

    return date.toLocaleString("en-IN", {
      day: "2-digit",
      month: "short",
      year: "numeric",
      hour: "2-digit",
      minute: "2-digit"
    });
  };

  // Show latest five queries
  const recentQueries = history.slice(0, 5);

  return (
    <div className="dashboard">

      {/* Welcome Section */}
      <section className="welcome-section">

        <div>
          <p className="welcome-label">
            <Sparkles size={16} />
            AI-POWERED DATABASE PLATFORM
          </p>

          <h1>Welcome to QueryBot AI</h1>

          <p>
            Ask questions in simple English and convert them
            into SQL queries instantly.
          </p>
        </div>

        <div className="welcome-decoration">
          <Database size={75} />
        </div>

      </section>

      {/* Dashboard Error */}
      {error && (
        <div className="dashboard-error">
          <AlertCircle size={18} />
          {error}
        </div>
      )}

      {/* Statistics */}
      <section className="stats-grid">

        {stats.map((stat) => {
          const Icon = stat.icon;

          return (
            <div className="stat-card" key={stat.title}>

              <div className="stat-top">

                <div className="stat-icon">
                  <Icon size={22} />
                </div>

                <ArrowUpRight
                  size={18}
                  className="stat-arrow"
                />

              </div>

              <h2>
                {loading ? (
                  <Loader2 className="dashboard-spinner" size={22} />
                ) : (
                  stat.value
                )}
              </h2>

              <h3>{stat.title}</h3>

              <p>{stat.description}</p>

            </div>
          );
        })}

      </section>

      {/* Dashboard Cards */}
      <section className="dashboard-grid">

        {/* Quick Actions */}
        <div className="dashboard-card quick-card">

          <div className="card-heading">
            <div>
              <h2>Quick Actions</h2>
              <p>Start working with your database.</p>
            </div>
          </div>

          <div
            className="quick-action"
            onClick={() => navigate("/assistant")}
            role="button"
            tabIndex={0}
            onKeyDown={(e) => {
              if (e.key === "Enter" || e.key === " ") {
                navigate("/assistant");
              }
            }}
          >

            <div className="quick-icon">
              <MessageSquare size={22} />
            </div>

            <div>
              <h3>Ask AI Assistant</h3>
              <p>Convert English questions into SQL.</p>
            </div>

          </div>

          <div
            className="quick-action"
            onClick={() => navigate("/connections")}
            role="button"
            tabIndex={0}
            onKeyDown={(e) => {
              if (e.key === "Enter" || e.key === " ") {
                navigate("/connections");
              }
            }}
          >

            <div className="quick-icon">
              <Database size={22} />
            </div>

            <div>
              <h3>Manage Connections</h3>
              <p>Connect and manage your databases.</p>
            </div>

          </div>

        </div>

        {/* Recent Activity */}
        <div className="dashboard-card activity-card">

          <div className="card-heading">
            <div>
              <h2>Recent Activity</h2>
              <p>Your latest database queries.</p>
            </div>

            <button
              type="button"
              className="view-history-button"
              onClick={() => navigate("/history")}
            >
              View All
            </button>

          </div>

          {loading ? (

            <div className="empty-activity">
              <Loader2
                size={28}
                className="dashboard-spinner"
              />
              <p>Loading recent activity...</p>
            </div>

          ) : recentQueries.length === 0 ? (

            <div className="empty-activity">
              <History size={34} />

              <h3>No Recent Activity</h3>

              <p>
                Execute your first query using the AI Assistant.
              </p>

            </div>

          ) : (

            <div className="recent-activity-list">

              {recentQueries.map((query) => {

                const isSuccess =
                  String(query.status).toUpperCase() === "SUCCESS";

                const isFailed =
                  String(query.status).toUpperCase() === "FAILED";

                return (
                  <div
                    className="recent-activity-item"
                    key={query.id}
                  >

                    <div className="recent-activity-icon">
                      {isSuccess ? (
                        <CheckCircle size={20} />
                      ) : isFailed ? (
                        <XCircle size={20} />
                      ) : (
                        <MessageSquare size={20} />
                      )}
                    </div>

                    <div className="recent-activity-info">

                      <h3>{query.question}</h3>

                      <p>
                        {formatDate(
                          query.created_at ||
                          query.date ||
                          query.executed_at
                        )}
                      </p>

                    </div>

                    <span
                      className={`activity-status ${
                        isSuccess
                          ? "success"
                          : isFailed
                          ? "failed"
                          : "pending"
                      }`}
                    >
                      {query.status || "PENDING"}
                    </span>

                  </div>
                );
              })}

            </div>

          )}

        </div>

      </section>

      {/* Footer */}
      <p className="dashboard-footer">
        QueryBot AI · Natural Language to SQL Platform
      </p>

    </div>
  );
}

export default Dashboard;

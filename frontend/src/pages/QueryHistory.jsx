
import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { History, Search, Loader2 } from "lucide-react";
import API from "../services/api";
import { RotateCcw } from "lucide-react";

function QueryHistory() {
  const [queries, setQueries] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState("");
  const [error, setError] = useState("");


  const navigate = useNavigate();

  const handleReuseQuery = (question) => {
    navigate("/assistant", {
      state: { question: question },
    });
  };

  const fetchHistory = async () => {
    try {
      setLoading(true);
      setError("");

      const response = await API.get("/queries/history/");

      // Support either a direct array or DRF pagination.
      const data = response.data;
      setQueries(data.history || []);
    } catch (err) {
      console.error("History fetch error:", err);
      setError(
        err.response?.data?.detail ||
        "Unable to load query history."
      );
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchHistory();
  }, []);

  const filteredQueries = queries.filter((query) =>
    query.question?.toLowerCase().includes(searchTerm.toLowerCase())
  );

  return (
    <div className="query-history-page">
      <div className="query-history-header">
        <div>
          <h1>Query History</h1>
          <p>View your previously executed AI queries.</p>
        </div>

        <div className="query-history-icon">
          <History size={25} />
        </div>
      </div>

      <div className="history-search">
        <Search size={19} />
        <input
          type="text"
          placeholder="Search your previous questions..."
          value={searchTerm}
          onChange={(e) => setSearchTerm(e.target.value)}
        />
      </div>

      {loading ? (
        <div className="history-loading">
          <Loader2 className="spin" size={25} />
          <p>Loading query history...</p>
        </div>
      ) : error ? (
        <div className="history-empty">
          <p>{error}</p>
          <button onClick={fetchHistory}>Try Again</button>
        </div>
      ) : filteredQueries.length === 0 ? (
        <div className="history-empty">
          <History size={35} />
          <h3>No queries found</h3>
          <p>Your previous queries will appear here.</p>
        </div>
      ) : (
        <div className="history-list">
          {filteredQueries.map((query) => (
            <div className="history-card" key={query.id}>
              <div className="history-card-top">
                <h3>{query.question}</h3>

                <span className={`history-status ${query.status?.toLowerCase()}`}>
                  {query.status}
                </span>
              </div>

              <div className="history-sql">
                <span>Generated SQL</span>
                <pre>{query.generated_sql || "SQL not available"}</pre>
              </div>

              <div className="history-meta">
                <span>
                  <strong>Rows:</strong>{" "}
                  {query.result?.row_count ?? query.row_count ?? 0}
                </span>

                <span>
                  <strong>Date:</strong>{" "}
                  {query.created_at
                    ? new Date(query.created_at).toLocaleString()
                    : "N/A"}
                </span>
              </div>
              <button
                type="button"
                className="reuse-query-button"
                onClick={() => handleReuseQuery(query.question)}
              >
                <RotateCcw size={15} />
                Reuse Query
              </button>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

export default QueryHistory;

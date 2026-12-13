
import { useEffect, useState } from "react";
import { Database, Table2, RefreshCw } from "lucide-react";
import API from "../services/api";

function SchemaExplorer() {
  const [connections, setConnections] = useState([]);
  const [selectedConnection, setSelectedConnection] = useState("");
  const [tables, setTables] = useState([]);
  const [relationships, setRelationships] = useState([]);
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState("");

  useEffect(() => {
    fetchConnections();
  }, []);

  const fetchConnections = async () => {
    try {
      const response = await API.get("/connections/");
      setConnections(response.data);
    } catch (error) {
      console.error("Error fetching connections:", error);
      setMessage("Unable to load database connections.");
    }
  };

  const fetchSchema = async () => {
    if (!selectedConnection) {
      setMessage("Please select a database connection.");
      return;
    }

    try {
      setLoading(true);
      setMessage("");

      const response = await API.get(
        `/connections/${selectedConnection}/schema/`
      );

      console.log("Database schema:", response.data);
      console.log("Response keys:", Object.keys(response.data));
console.log("Tables property:", response.data.tables);

      setTables(response.data.tables || []);
      setRelationships(response.data.relationships || []);
      console.log("First table columns:", response.data.tables[0].columns);
      console.log("Database relationships:", response.data.relationships);
    } catch (error) {
      console.error("Schema error:", error);
      setMessage("Unable to fetch database schema.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="schema-page">
      <div className="schema-header">
        <div>
          <h1>Schema Explorer</h1>
          <p>Explore your database tables and columns.</p>
        </div>
      </div>

      <div className="schema-selector">
        <div className="schema-select-field">
          <label>Select Database Connection</label>

          <select
            value={selectedConnection}
            onChange={(e) => setSelectedConnection(e.target.value)}
          >
            <option value="">Choose a connection</option>

            {connections.map((connection) => (
              <option key={connection.id} value={connection.id}>
                {connection.connection_name}
              </option>
            ))}
          </select>
        </div>

        <button
          className="schema-load-btn"
          onClick={fetchSchema}
          disabled={loading}
        >
          <RefreshCw size={16} />
          {loading ? "Loading..." : "Load Schema"}
        </button>
      </div>

      {message && <p className="schema-message">{message}</p>}

      <div className="schema-tables">
        {tables.length > 0 ? (
          tables.map((table, index) => (
            <div className="schema-table-card" key={index}>
              <div className="schema-table-heading">
                <Table2 size={20} />
                <h3>{table.table_name}</h3>
              </div>

              <div className="schema-columns">

                {table.columns?.map((column, columnIndex) => (
                  <div className="schema-column" key={columnIndex}>
                    <div>
                      <span>{column.name}</span>

                      {column.key === "PRI" && (
                        <span className="schema-primary-key"> 🔑 PK</span>
                      )}
                    </div>

                    <span>{column.type}</span>
                  </div>
                ))}

              </div>
            </div>
          ))
        ) : (
          !loading && (
            <div className="schema-empty">
              <Database size={35} />
              <h3>No Schema Loaded</h3>
              <p>Select a connection and click Load Schema.</p>
            </div>
          )
        )}
      </div>
      {/* TABLE RELATIONSHIPS */}
{relationships.length > 0 && (
  <div className="schema-relationships">
    <h2>Table Relationships</h2>

    {relationships.map((relation, index) => (
      <div className="relationship-card" key={index}>
        <div className="relationship-table">
          <strong>{relation.table}</strong>
          <span>{relation.column}</span>
        </div>

        <div className="relationship-arrow">
          <span>→</span>
          <small>References</small>
        </div>

        <div className="relationship-table">
          <strong>{relation.referenced_table}</strong>
          <span>{relation.referenced_column}</span>
        </div>
      </div>
    ))}
  </div>
)}
    </div>
  );
}

export default SchemaExplorer;

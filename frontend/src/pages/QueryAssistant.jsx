
import { useEffect, useState } from "react";
import { useLocation } from "react-router-dom";

import {
  Bot,
  Send,
  Database,
  Sparkles,
  Code,
  Loader2,
  BarChart3,
  Download
} from "lucide-react";

import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip
} from "recharts";

import API from "../services/api";

function QueryAssistant() {
  const location = useLocation();

  // States
  const [connections, setConnections] = useState([]);
  const [selectedConnection, setSelectedConnection] = useState("");

  const [question, setQuestion] = useState(
    location.state?.question || ""
  );

  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState(null);
  const [message, setMessage] = useState("");

  const [explanation, setExplanation] = useState("");
  const [explaining, setExplaining] = useState(false);

  // Fetch database connections
  const fetchConnections = async () => {
    try {
      const response = await API.get("/connections/");

      setConnections(
        Array.isArray(response.data)
          ? response.data
          : response.data.results || []
      );

    } catch (error) {
      console.error("Connection loading error:", error);
      setMessage("Unable to load database connections.");
    }
  };

  // Load connections when component mounts
  useEffect(() => {
    fetchConnections();
  }, []);

  // Receive question from Query History
  useEffect(() => {
    if (location.state?.question) {
      setQuestion(location.state.question);
      setResult(null);
      setExplanation("");
      setMessage("");

      window.history.replaceState(
        {},
        document.title,
        window.location.pathname
      );
    }
  }, [location.state]);

  // Execute natural language query
  const handleSubmit = async (e) => {
    e.preventDefault();

    if (!selectedConnection) {
      setMessage("Please select a database connection.");
      return;
    }

    if (!question.trim()) {
      setMessage("Please enter your question.");
      return;
    }

    try {
      setLoading(true);
      setMessage("");
      setResult(null);
      setExplanation("");

      const response = await API.post("/queries/execute/", {
        connection_id: Number(selectedConnection),
        question: question.trim()
      });

      console.log("Query API Response:", response.data);

      setResult(response.data);

    } catch (error) {
      console.error("Query execution error:", error);

      setMessage(
        error.response?.data?.error ||
        error.response?.data?.detail ||
        error.response?.data?.message ||
        "Unable to execute your query."
      );

    } finally {
      setLoading(false);
    }
  };

  // Explain generated SQL
  const handleExplainSQL = async () => {
    if (!result?.generated_sql) {
      setMessage("No SQL query available to explain.");
      return;
    }

    try {
      setExplaining(true);
      setExplanation("");
      setMessage("");

      const response = await API.post("/queries/explain/", {
        connection_id: Number(selectedConnection),
        sql: result.generated_sql
      });

      setExplanation(response.data.explanation);

    } catch (error) {
      console.error("SQL explanation error:", error);

      setMessage(
        error.response?.data?.error ||
        "Unable to explain SQL."
      );

    } finally {
      setExplaining(false);
    }
  };

  // Export query results as CSV
  const handleExportCSV = () => {
    const columns = result?.result?.columns || [];
    const rows = result?.result?.rows || [];

    if (!columns.length || !rows.length) {
      setMessage("No query results available to export.");
      return;
    }

    const escapeCSV = (value) => {
      const text =
        value === null || value === undefined
          ? ""
          : String(value);

      return `"${text.replace(/"/g, '""')}"`;
    };

    const csvContent = [
      columns.map(escapeCSV).join(","),

      ...rows.map((row) =>
        columns.map((column, index) => {
          const value = Array.isArray(row)
            ? row[index]
            : row[column];

          return escapeCSV(value);
        }).join(",")
      )

    ].join("\r\n");

    const blob = new Blob(
      ["\uFEFF" + csvContent],
      { type: "text/csv;charset=utf-8;" }
    );

    const url = URL.createObjectURL(blob);

    const link = document.createElement("a");
    link.href = url;
    link.download = "querybot-results.csv";

    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);

    URL.revokeObjectURL(url);

    setMessage("CSV downloaded successfully!");
  };

  // Export query results as JSON
  const handleExportJSON = () => {
    const columns = result?.result?.columns || [];
    const rows = result?.result?.rows || [];

    if (!columns.length || !rows.length) {
      setMessage("No query results available to export.");
      return;
    }

    const jsonData = rows.map((row) => {
      const record = {};

      columns.forEach((column, index) => {
        record[column] = Array.isArray(row)
          ? row[index]
          : row[column];
      });

      return record;
    });

    const blob = new Blob(
      [JSON.stringify(jsonData, null, 2)],
      { type: "application/json" }
    );

    const url = URL.createObjectURL(blob);

    const link = document.createElement("a");
    link.href = url;
    link.download = "querybot-results.json";

    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);

    URL.revokeObjectURL(url);

    setMessage("JSON downloaded successfully!");
  };

  // Prepare chart data
  const chartColumns = result?.result?.columns || [];
  const chartRows = result?.result?.rows || [];

  // Get cell value from a result row
  const getCellValue = (row, column) => {
    if (Array.isArray(row)) {
      return row[chartColumns.indexOf(column)];
    }

    return row[column];
  };

  // Identify numeric columns
  const isNumericColumn = (column) => {
    return chartRows.some((row) => {
      const value = getCellValue(row, column);

      return (
        value !== null &&
        value !== undefined &&
        value !== "" &&
        Number.isFinite(Number(value))
      );
    });
  };

  // Prefer meaningful numeric columns
  const preferredNumericColumn = chartColumns.find(
    (column) =>
      /salary|amount|total|average|avg|count|revenue|price/i.test(column) &&
      isNumericColumn(column) &&
      !/^(id|.*_id)$/i.test(column)
  );

  const numericColumn =
    preferredNumericColumn ||
    chartColumns.find(
      (column) =>
        !/^(id|.*_id)$/i.test(column) &&
        isNumericColumn(column)
    );

  // Find a category column
  const categoryColumn = chartColumns.find(
    (column) =>
      column !== numericColumn &&
      chartRows.some((row) => {
        const value = getCellValue(row, column);

        return (
          value !== null &&
          value !== undefined &&
          !Number.isFinite(Number(value))
        );
      })
  );

  // Convert database results into chart format
  const chartData =
    numericColumn && categoryColumn
      ? chartRows
          .map((row) => ({
            name: String(
              getCellValue(row, categoryColumn) ?? "Unknown"
            ),
            value: Number(
              getCellValue(row, numericColumn)
            )
          }))
          .filter((item) => Number.isFinite(item.value))
      : [];

  return (
    <div className="query-assistant-page">

      {/* Header */}
      <div className="query-assistant-header">

        <div className="query-assistant-icon">
          <Bot size={28} />
        </div>

        <div>
          <h1>AI Query Assistant</h1>

          <p>
            Ask questions about your database using simple English.
          </p>
        </div>

      </div>

      {/* Question Form */}
      <div className="query-assistant-card">

        <div className="query-card-heading">
          <Sparkles size={20} />
          <h2>Ask Your Database</h2>
        </div>

        <form onSubmit={handleSubmit}>

          {/* Database Selection */}
          <div className="query-select-field">

            <label>
              <Database size={16} />
              Select Database
            </label>

            <select
              value={selectedConnection}
              onChange={(e) =>
                setSelectedConnection(e.target.value)
              }
            >
              <option value="">Choose a connection</option>

              {connections.map((connection) => (
                <option
                  key={connection.id}
                  value={connection.id}
                >
                  {connection.connection_name}
                </option>
              ))}

            </select>

          </div>

          {/* User Question */}
          <div className="query-input-field">

            <label>Your Question</label>

            <textarea
              rows="5"
              value={question}
              onChange={(e) => setQuestion(e.target.value)}
              placeholder="Example: Show all employees working in Python department..."
            />

          </div>

          {/* Submit Button */}
          <button
            type="submit"
            className="generate-query-btn"
            disabled={loading}
          >
            {loading ? (
              <>
                <Loader2 size={18} />
                Executing Query...
              </>
            ) : (
              <>
                <Send size={18} />
                Generate & Execute SQL
              </>
            )}
          </button>

        </form>

        {/* Error / Success Message */}
        {message && (
          <div className="query-error-message">
            {message}
          </div>
        )}

      </div>

      {/* Query Result */}
      {result && (
        <div className="query-result-card">

          <div className="query-result-heading">
            <Code size={20} />
            <h2>Query Result</h2>
          </div>

          {/* Generated SQL */}
          <h3>Generated SQL</h3>

          <pre>{result.generated_sql}</pre>

          {/* Explain SQL Button */}
          <button
            type="button"
            className="explain-sql-button"
            onClick={handleExplainSQL}
            disabled={explaining}
          >
            {explaining ? (
              <>
                <Loader2 size={16} />
                Explaining...
              </>
            ) : (
              <>
                <Sparkles size={16} />
                Explain SQL
              </>
            )}
          </button>

          {/* AI Explanation */}
          {explanation && (
            <div className="sql-explanation">

              <h3>
                <Sparkles size={18} />
                AI SQL Explanation
              </h3>

              <p>{explanation}</p>

            </div>
          )}

          {/* Result Summary */}
          <div className="query-result-summary">

            <p>
              <strong>Status:</strong>{" "}
              {result.message}
            </p>

            <p>
              <strong>Rows returned:</strong>{" "}
              {result.result?.row_count ?? 0}
            </p>

            <p>
              <strong>Execution time:</strong>{" "}
              {result.execution_time} seconds
            </p>

          </div>

          {/* Export Buttons */}
          {chartRows.length > 0 && (
            <div className="export-buttons">

              <button
                type="button"
                className="export-csv-button"
                onClick={handleExportCSV}
              >
                <Download size={18} />
                Export CSV
              </button>

              <button
                type="button"
                className="export-json-button"
                onClick={handleExportJSON}
              >
                <Download size={18} />
                Export JSON
              </button>

            </div>
          )}

          {/* Data Table */}
          {chartRows.length > 0 && (
            <div className="query-data-table">

              <h3>Data Records</h3>

              <div className="query-table-scroll">

                <table>

                  <thead>
                    <tr>
                      {chartColumns.map((column) => (
                        <th key={column}>{column}</th>
                      ))}
                    </tr>
                  </thead>

                  <tbody>
                    {chartRows.map((row, index) => (
                      <tr key={index}>
                        {chartColumns.map((column, columnIndex) => {
                          const value = getCellValue(row, column);

                          return (
                            <td key={columnIndex}>
                              {value === null || value === undefined
                                ? "NULL"
                                : String(value)}
                            </td>
                          );
                        })}
                      </tr>
                    ))}
                  </tbody>

                </table>

              </div>

            </div>
          )}

          {/* Dynamic Chart */}
          {chartData.length > 0 && (
            <div className="chart-section">

              <div className="chart-heading">
                <BarChart3 size={21} />
                <h3>Query Result Visualization</h3>
              </div>

              <p className="chart-description">
                {numericColumn} by {categoryColumn}
              </p>

              <ResponsiveContainer width="100%" height={350}>

                <BarChart data={chartData}>

                  <CartesianGrid strokeDasharray="3 3" />

                  <XAxis
                    dataKey="name"
                    tick={{ fontSize: 12 }}
                  />

                  <YAxis />

                  <Tooltip />

                  <Bar
                    dataKey="value"
                    fill="#6c5ce7"
                    radius={[6, 6, 0, 0]}
                  />

                </BarChart>

              </ResponsiveContainer>

            </div>
          )}

          {/* Chart Unavailable Message */}
          {chartRows.length > 0 && chartData.length === 0 && (
            <p className="chart-unavailable">
              Chart visualization is unavailable for this result.
              Try a query containing a category and a numeric value.
            </p>
          )}

        </div>
      )}

    </div>
  );
}

export default QueryAssistant;

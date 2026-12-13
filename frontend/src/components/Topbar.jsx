
import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { Search, UserCircle } from "lucide-react";
import API from "../services/api";

const pages = [
  { name: "Dashboard", path: "/" },
  { name: "Connections", path: "/connections" },
  { name: "Schema Explorer", path: "/schema" },
  { name: "AI Assistant", path: "/assistant" },
  { name: "Query History", path: "/history" },
  { name: "Profile", path: "/profile" },
];

function Topbar() {
  const navigate = useNavigate();

  const [user, setUser] = useState(null);
  const [search, setSearch] = useState("");
  const [showResults, setShowResults] = useState(false);
  const [connections, setConnections] = useState([]);
  const [history, setHistory] = useState([]);

  useEffect(() => {
    const fetchData = async () => {
      try {
        const [profileResponse, connectionResponse, historyResponse] =
          await Promise.all([
            API.get("/accounts/profile/"),
            API.get("/connections/"),
            API.get("/queries/history/"),
          ]);

        setUser(profileResponse.data);
        setConnections(
          connectionResponse.data.results || connectionResponse.data
        );
        setHistory(historyResponse.data.history || []);
      } catch (error) {
        console.error("Topbar data error:", error);
      }
    };

    fetchData();
  }, []);

  const query = search.trim().toLowerCase();

  const filteredPages = pages.filter((page) =>
    page.name.toLowerCase().includes(query)
  );

  const filteredConnections = connections.filter((connection) =>
    connection.connection_name?.toLowerCase().includes(query)
  );

  const filteredHistory = history.filter((item) =>
    item.question?.toLowerCase().includes(query)
  );

  const hasResults =
    filteredPages.length > 0 ||
    filteredConnections.length > 0 ||
    filteredHistory.length > 0;

  const openResult = (path) => {
    navigate(path);
    setSearch("");
    setShowResults(false);
  };

  return (
    <header className="topbar">
      <div className="topbar-search">
        <Search size={18} />

        <input
          type="text"
          placeholder="Search pages, connections, queries..."
          value={search}
          onChange={(e) => {
            setSearch(e.target.value);
            setShowResults(true);
          }}
          onFocus={() => setShowResults(true)}
        />

        {showResults && query && (
          <div className="search-results">
            {!hasResults && <p>No results found.</p>}

            {filteredPages.length > 0 && (
              <>
                <h4>Pages</h4>
                {filteredPages.map((page) => (
                  <button
                    key={page.path}
                    onClick={() => openResult(page.path)}
                  >
                    {page.name}
                  </button>
                ))}
              </>
            )}

            {filteredConnections.length > 0 && (
              <>
                <h4>Connections</h4>
                {filteredConnections.map((connection) => (
                  <button
                    key={connection.id}
                    onClick={() => openResult("/connections")}
                  >
                    {connection.connection_name}
                  </button>
                ))}
              </>
            )}

            {filteredHistory.length > 0 && (
              <>
                <h4>Query History</h4>
                {filteredHistory.slice(0, 5).map((item) => (
                  <button
                    key={item.id}
                    onClick={() => {
                      navigate("/assistant", {
                        state: { question: item.question },
                      });
                      setSearch("");
                      setShowResults(false);
                    }}
                  >
                    {item.question}
                  </button>
                ))}
              </>
            )}
          </div>
        )}
      </div>

      <div className="topbar-right">
        <div className="user-info">
          <UserCircle size={22} />
          <div>
            <span>Welcome {user?.username || "User"}</span>
            <small>{user?.email || ""}</small>
          </div>
        </div>
      </div>
    </header>
  );
}

export default Topbar;

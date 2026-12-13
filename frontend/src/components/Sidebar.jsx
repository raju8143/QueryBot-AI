
import {
  LayoutDashboard,
  Database,
  Table2,
  MessageSquare,
  History,
  UserCircle,
  LogOut,
  Bot
} from "lucide-react";

import { NavLink } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import { useNavigate } from "react-router-dom";

const menuItems = [
  { name: "Dashboard", path: "/", icon: LayoutDashboard },
  { name: "Connections", path: "/connections", icon: Database },
  { name: "Schema Explorer", path: "/schema", icon: Table2 },
  { name: "AI Assistant", path: "/assistant", icon: MessageSquare },
  { name: "Query History", path: "/history", icon: History },
  { name: "Profile", path: "/profile", icon: UserCircle }
];

function Sidebar() {
  const { logout } = useAuth();
  const navigate = useNavigate();

  const handleLogout = () => {
    logout();
    navigate("/login");
  };
  return (
    <aside className="sidebar">
      <div className="brand">
        <div className="brand-icon">
          <Bot size={25} />
        </div>
        <div>
          <h2>QueryBot AI</h2>
          <span>SMART SQL ASSISTANT</span>
        </div>
      </div>

      <div className="sidebar-section">
        <p className="sidebar-label">MAIN MENU</p>

        <nav className="sidebar-nav">
          {menuItems.map((item) => {
            const Icon = item.icon;

            return (
              <NavLink
                key={item.path}
                to={item.path}
                end={item.path === "/"}
                className={({ isActive }) =>
                  isActive ? "nav-link active" : "nav-link"
                }
              >
                <Icon size={19} />
                <span>{item.name}</span>
              </NavLink>
            );
          })}
        </nav>
      </div>

      <div className="sidebar-bottom">
        <div className="sidebar-status">
          <span className="status-dot"></span>
          Backend connection
          <strong>Ready</strong>
        </div>

        <button
          className="logout-button"
          onClick={handleLogout}
        >
          <LogOut size={18} />
          Logout
        </button>
      </div>
    </aside>
  );
}

export default Sidebar;

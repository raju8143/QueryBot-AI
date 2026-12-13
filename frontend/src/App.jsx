
import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";

import { useAuth } from "./context/AuthContext";

import DashboardLayout from "./layouts/DashboardLayout";

import Dashboard from "./pages/Dashboard";
import Login from "./pages/Login";
import Register from "./pages/Register";
import Connections from "./pages/Connections";
import SchemaExplorer from "./pages/SchemaExplorer";
import QueryAssistant from "./pages/QueryAssistant";
import QueryHistory from "./pages/QueryHistory";
import Profile from "./pages/Profile";

function ProtectedRoute({ children }) {
  const { isAuthenticated } = useAuth();

  if (!isAuthenticated) {
    return <Navigate to="/login" replace />;
  }

  return children;
}

function App() {
  return (
    <BrowserRouter>
      <Routes>

        {/* Public Pages */}
        <Route path="/login" element={<Login />} />
        <Route path="/register" element={<Register />} />

        {/* Protected Dashboard Pages */}
        <Route
          path="/*"
          element={
            <ProtectedRoute>
              <DashboardLayout>
                <Routes>
                  <Route path="/" element={<Dashboard />} />
                  <Route path="/connections" element={<Connections />} />
                  <Route path="/schema" element={<SchemaExplorer />} />
                  <Route path="/assistant" element={<QueryAssistant />} />
                  <Route path="/history" element={<QueryHistory />} />
                  <Route path="/profile" element={<Profile />} />
                </Routes>
              </DashboardLayout>
            </ProtectedRoute>
          }
        />

      </Routes>
    </BrowserRouter>
  );
}

export default App;


import { useEffect, useState } from "react";
import {
  UserCircle,
  Mail,
  ShieldCheck,
  CalendarDays,
  Loader2
} from "lucide-react";

import API from "../services/api";

function Profile() {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    const fetchProfile = async () => {
      try {
        setLoading(true);
        setError("");

        const response = await API.get("/accounts/profile/");

        setUser(response.data);
      } catch (err) {
        console.error("Profile loading error:", err);

        setError(
          err.response?.data?.detail ||
          "Unable to load profile information."
        );
      } finally {
        setLoading(false);
      }
    };

    fetchProfile();
  }, []);

  if (loading) {
    return (
      <div className="profile-loading">
        <Loader2 size={28} className="profile-loader" />
        <p>Loading profile...</p>
      </div>
    );
  }

  if (error) {
    return (
      <div className="profile-page">
        <div className="profile-error">
          {error}
        </div>
      </div>
    );
  }

  if (!user) return null;

  const formattedDate = user.created_at
    ? new Date(user.created_at).toLocaleDateString("en-IN", {
        day: "2-digit",
        month: "long",
        year: "numeric"
      })
    : "Not available";

  return (
    <div className="profile-page">

      <div className="profile-header">
        <div>
          <h1>My Profile</h1>
          <p>View your account information.</p>
        </div>
      </div>

      <div className="profile-card">

        <div className="profile-banner">
          <div className="profile-avatar">
            <UserCircle size={64} />
          </div>

          <h2>{user.username}</h2>
          <p>{user.email}</p>

          <span className="profile-role">
            {user.role}
          </span>
        </div>

        <div className="profile-details">

          <h3>Account Information</h3>

          <div className="profile-detail-item">
            <div className="profile-detail-icon">
              <UserCircle size={20} />
            </div>

            <div>
              <span>Username</span>
              <strong>{user.username}</strong>
            </div>
          </div>

          <div className="profile-detail-item">
            <div className="profile-detail-icon">
              <Mail size={20} />
            </div>

            <div>
              <span>Email Address</span>
              <strong>{user.email}</strong>
            </div>
          </div>

          <div className="profile-detail-item">
            <div className="profile-detail-icon">
              <ShieldCheck size={20} />
            </div>

            <div>
              <span>Account Role</span>
              <strong>{user.role}</strong>
            </div>
          </div>

          <div className="profile-detail-item">
            <div className="profile-detail-icon">
              <CalendarDays size={20} />
            </div>

            <div>
              <span>Joined Date</span>
              <strong>{formattedDate}</strong>
            </div>
          </div>

        </div>

      </div>

    </div>
  );
}

export default Profile;

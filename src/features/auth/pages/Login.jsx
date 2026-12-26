import { useState } from "react";
import { Navigate, useNavigate } from "react-router-dom";
import { ShieldCheck, LockKeyhole, Mail } from "lucide-react";
import { useAuth } from "../../../context/AuthContext";

export default function Login() {
  const navigate = useNavigate();
  const { login, isAuthenticated, isSuperAdmin, isAdmin } = useAuth();

  const [form, setForm] = useState({
    identifier: "",
    password: "",
  });

  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  if (isAuthenticated) {
    return (
      <Navigate
        to={isSuperAdmin ? "/super-admin/dashboard" :
            isAdmin ? "/admin/dashboard" : "/unauthorized"}
        replace
      />
    );
  }

  const handleSubmit = async (event) => {
    event.preventDefault();
    setError("");

    if (!form.identifier.trim() || !form.password) {
      setError("Please enter your login details.");
      return;
    }

    try {
      setSubmitting(true);

      const user = await login({
        identifier: form.identifier.trim(),
        password: form.password,
      });

      const roles = user.roles || [];

      if (roles.some((role) => role.code === "SUPER_ADMIN")) {
        navigate("/super-admin/dashboard", { replace: true });
      } else if (roles.some((role) => role.code === "ADMIN")) {
        navigate("/admin/dashboard", { replace: true });
      } else {
        setError("This account does not have portal access.");
      }
    } catch (err) {
      setError(
        err.response?.data?.message ||
        "Unable to login. Please try again."
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="login-page">
      <div className="login-card">
        <div className="login-logo">
          <ShieldCheck size={28} />
        </div>

        <h1>Welcome back</h1>
        <p className="login-subtitle">
          Sign in to your E-Commerce management portal.
        </p>

        <form onSubmit={handleSubmit}>
          <label>Email or Mobile Number</label>

          <div className="login-input">
            <Mail size={18} />
            <input
              type="text"
              placeholder="Enter email or mobile number"
              value={form.identifier}
              onChange={(e) =>
                setForm({ ...form, identifier: e.target.value })
              }
              autoComplete="username"
            />
          </div>

          <label>Password</label>

          <div className="login-input">
            <LockKeyhole size={18} />
            <input
              type="password"
              placeholder="Enter password"
              value={form.password}
              onChange={(e) =>
                setForm({ ...form, password: e.target.value })
              }
              autoComplete="current-password"
            />
          </div>

          {error && <div className="login-error">{error}</div>}

          <button
            className="login-button"
            type="submit"
            disabled={submitting}
          >
            {submitting ? "Signing in..." : "Sign In"}
          </button>
        </form>

        <p className="login-footer">
          Secure E-Commerce Administration
        </p>
      </div>
    </div>
  );
}
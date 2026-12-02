import { useLocation, useNavigate } from "react-router-dom";
import "./css/createNewPassword.css";
import { useState } from "react";
import { toast, Toaster } from "sonner";
import API_URL from "../script";

export default function CreateNewPassword() {
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [hidePassword1, setHidePassword1] = useState(true);
  const [hidePassword2, setHidePassword2] = useState(true);
  const [lockSubmit, setLockSubmit] = useState(false);

  const navigate = useNavigate();

  const location = useLocation();

  async function setNewPassword(e) {
    e.preventDefault();

    if (!password.trim() || !confirmPassword.trim()) {
      toast.error("Please fill all the required fields!");
      return;
    }

    if (!(password === confirmPassword)) {
      toast.error("Password not matching !");
      return;
    }
    setLockSubmit(true);
    try {
      const res = await fetch(`${API_URL}/setNewPassword`, {
        method: "POST",
        body: JSON.stringify({ email: location.state.email, password }),
        headers: {
          "Content-Type": "application/json",
        },
      });
      const data = await res.json();
      if (data.status === "200") {
        toast.success(data.message);
        setTimeout(() => {
          navigate("/");
        }, 1500);
      } else {
        toast.error(data.message);
        setLockSubmit(false);
      }
    } catch (error) {
      console.log("new password error", error.message);
    }
  }

  return (
    <div className="reset-page">
      <Toaster position="top-right" />
      <div className="reset-container">
        <form className="reset-form-card" onSubmit={setNewPassword}>
          <h2>Create New Password 🔐</h2>

          <p>
            Your identity has been verified. Create a new password for your
            OneChat account.
          </p>

          <div className="reset-input-group">
            <input
              type={hidePassword1 ? "password" : "text"}
              id="password"
              placeholder=" "
              value={password}
              onChange={(e) => setPassword(e.target.value)}
            />
            <label htmlFor="password">New Password</label>
            <span
              id="togglePassword"
              onClick={() => setHidePassword1(!hidePassword1)}
            >
              {hidePassword1 ? "🙈" : "👁️"}
            </span>
          </div>

          <div className="reset-input-group">
            <input
              type={hidePassword2 ? "password" : "text"}
              id="confirmPassword"
              placeholder=" "
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
            />
            <label htmlFor="confirmPassword">Confirm Password</label>
            <span
              id="togglePassword"
              onClick={() => setHidePassword2(!hidePassword2)}
            >
              {hidePassword2 ? "🙈" : "👁️"}
            </span>
          </div>

          <button type="submit" className="forgot-btn" disabled={lockSubmit}>
            {lockSubmit ? (
              <span className="button-spinner"></span>
            ) : (
              "Update Password"
            )}
          </button>
        </form>
      </div>
    </div>
  );
}

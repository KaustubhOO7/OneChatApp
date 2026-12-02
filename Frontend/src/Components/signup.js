import { useEffect, useState } from "react";
import "./css/signup.css";
import { Link, useNavigate } from "react-router-dom";
import { Toaster, toast } from "sonner";
import API_URL from "../script";

export default function CreateAccount() {
  const INITIAL_TIME = 30;
  const [name, setName] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [email, setEmail] = useState("");
  const [hidePassword1, setHidePassword1] = useState(true);
  const [hidePassword2, setHidePassword2] = useState(true);
  const [lockSubmit, setLockSubmit] = useState(false);
  const [change, setChange] = useState(false);
  const [otp, setOtp] = useState("");
  const [time, setTime] = useState(INITIAL_TIME);
  const [isTimerActive, setIsTimerActive] = useState(true);

  const navigate = useNavigate();

  async function handleResendOtp() {
    try {
      setOtp("");
      const res = await fetch(`${API_URL}/forgotPassword`, {
        method: "PATCH",
        body: JSON.stringify({ email }),
        headers: {
          "Content-Type": "application/json",
        },
      });

      const data = await res.json();
      if (data.status === "200") {
        toast.success("OTP Sent");

        setTime(INITIAL_TIME);
        setIsTimerActive(true);
      }
    } catch (error) {
      console.log(error);
    }
  }

  const handleVerifyEmail = async (e) => {
    e.preventDefault();
    if (
      !name.trim() ||
      !password.trim() ||
      !email.trim() ||
      !confirmPassword.trim()
    ) {
      toast.error("Please provide the necessary details to proceed!!");
      return;
    }

    if (!(password === confirmPassword)) {
      toast.error("Password not matching");
      return;
    }

    setLockSubmit(true);
    try {
      const res = await fetch(`${API_URL}/verifyEmail`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          email,
        }),
      });
      const data = await res.json();
      if (data.status === "200") {
        toast.success(data.message);
        setLockSubmit(false);
        setChange(true);
      } else if (data.status === "404") {
        toast.error(data.message);
        setLockSubmit(false);
      } else {
        toast.error(data.message);
        setLockSubmit(false);
      }
    } catch (error) {
      toast.error(error.message);
    }
  };

  async function handleVerifyOtpAndCreateAccount(e) {
    e.preventDefault();

    if (!otp.trim()) {
      toast.error("Please fill all the required fields!");
      return;
    }

    if (otp.length < 6) {
      toast.error("Please enter a valid 6-digit OTP.");
      return;
    }

    setLockSubmit(true);

    try {
      const res = await fetch(`${API_URL}/create`, {
        method: "POST",
        body: JSON.stringify({ name, email, otp, password }),
        headers: {
          "Content-Type": "application/json",
        },
      });

      const data = await res.json();
      if (data.status === "200") {
        toast.success(data.message);
        setLockSubmit(false);
        setTimeout(() => {
          navigate("/");
        }, 1000);
      } else {
        toast.error(data.message);
        setLockSubmit(false);
      }
    } catch (error) {
      toast.error();
      setLockSubmit(false);
    }
  }

  //30 Sec Timer to send new OTP
  useEffect(
    function () {
      if (!change) return;
      let intervalId;
      if (isTimerActive && time > 0) {
        intervalId = setInterval(() => {
          setTime((prev) => prev - 1);
        }, 1000);
      } else if (time === 0) {
        setIsTimerActive(false);
      }
      return () => clearInterval(intervalId);
    },
    [isTimerActive, time, change],
  );

  return (
    <div className="signup-page">
      <Toaster position="top-right" />

      <div className="signup-container">
        <form
          className="signup-form-card"
          onSubmit={
            change ? handleVerifyOtpAndCreateAccount : handleVerifyEmail
          }
        >
          {change ? (
            <>
              <h2>Verify Your Email 📧</h2>

              <p>
                We've sent a 6-digit verification code to your registered email.
                Enter the code below to continue.
              </p>
              <div className="forgot-input-group">
                <input
                  id="otp"
                  type="text"
                  inputMode="numeric"
                  maxLength={6}
                  value={otp}
                  placeholder=" "
                  autoComplete="one-time-code"
                  onChange={(e) => {
                    const value = e.target.value.replace(/\D/g, "");
                    setOtp(value);
                  }}
                />
                <label htmlFor="otp">Verify Code</label>
              </div>
              <div className="resend-container">
                {isTimerActive ? (
                  `Resend OTP in ${time}s`
                ) : (
                  <button
                    type="button"
                    className="resend-btn"
                    onClick={handleResendOtp}
                  >
                    Resend OTP
                  </button>
                )}
              </div>
              <button
                type="submit"
                className="forgot-btn"
                disabled={lockSubmit}
              >
                {lockSubmit ? (
                  <span className="button-spinner"></span>
                ) : (
                  "Verify OTP"
                )}
              </button>
            </>
          ) : (
            <>
              <h2>Create Account ✨</h2>
              <p>Create your account to continue</p>
              <div className="signup-input-group">
                <input
                  type="text"
                  placeholder=" "
                  id="name"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                />
                <label htmlFor="name">Full Name</label>
              </div>
              <div className="signup-input-group">
                <input
                  type="email"
                  placeholder=" "
                  id="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                />
                <label htmlFor="email">Email Address</label>
              </div>
              <div className="signup-input-group signup-password-group">
                <input
                  type={hidePassword1 ? "password" : "text"}
                  placeholder=" "
                  id="password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                />
                <label htmlFor="password">Password</label>

                <span
                  className="signup-password-toggle"
                  onClick={() => setHidePassword1(!hidePassword1)}
                >
                  {hidePassword1 ? "🙈" : "👁️"}
                </span>
              </div>
              <div className="signup-input-group signup-password-group">
                <input
                  type={hidePassword2 ? "password" : "text"}
                  placeholder=" "
                  id="confirmPassword"
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                />
                <label htmlFor="confirmPassword">Confirm Password</label>

                <span
                  className="signup-password-toggle"
                  onClick={() => setHidePassword2(!hidePassword2)}
                >
                  {hidePassword2 ? "🙈" : "👁️"}
                </span>
              </div>
              <button className="signup-btn" disabled={lockSubmit}>
                {lockSubmit ? (
                  <span className="button-spinner"></span>
                ) : (
                  "Create Account"
                )}
              </button>{" "}
            </>
          )}

          <div className="signup-links">
            <Link to="/">Already have an account? Login</Link>
          </div>
        </form>
      </div>
    </div>
  );
}

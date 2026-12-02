import { useEffect, useState } from "react";
import "./css/forgotPassword.css";
import { Link, useNavigate } from "react-router-dom";
import { toast, Toaster } from "sonner";
import API_URL from "../script";

export default function ForgotPassword() {
  const INITIAL_TIME = 30;
  const [email, setEmail] = useState("");
  const [otp, setOtp] = useState("");
  const [change, setChange] = useState(false);
  const [time, setTime] = useState(INITIAL_TIME);
  const [isTimerActive, setIsTimerActive] = useState(true);
  const [lockSubmit, setLockSubmit] = useState(false);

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

  async function handleForgotPassword(e) {
    e.preventDefault();
    if (!email.trim()) {
      toast.error("Please fill all the required fields!");
      return;
    }

    setLockSubmit(true);

    try {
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
        setChange(true);
        setTime(INITIAL_TIME);
        setIsTimerActive(true);
        setLockSubmit(false);
      } else {
        toast.error(data.message);
        setLockSubmit(false);
      }
    } catch (error) {
      console.log(error);
    }
  }

  async function handleVerifyOTP(e) {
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
      const res = await fetch(`${API_URL}/verifyOtp`, {
        method: "POST",
        body: JSON.stringify({ email, otp }),
        headers: {
          "Content-Type": "application/json",
        },
      });

      const data = await res.json();
      if (data.status === "200") {
        toast.success(data.message);
        setTimeout(() => {
          navigate("/updatePassword", { state: { email } });
        }, 1000);
      } else {
        toast.error(data.message);
        setLockSubmit(false);
      }
    } catch (error) {
      console.log(error);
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
    <div className="forgot-page">
      <Toaster position="top-right" />
      <div className="forgot-container">
        <form
          className="forgot-form-card"
          onSubmit={change ? handleVerifyOTP : handleForgotPassword}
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
              <h2>Forgot Password 🔒</h2>
              <p>
                Enter your email address and we'll send you a 6-digit OTP to
                reset your password.
              </p>
              <div className="forgot-input-group">
                <input
                  type="email"
                  id="email"
                  placeholder=" "
                  value={email}
                  autoComplete="email"
                  onChange={(e) => setEmail(e.target.value)}
                />
                <label htmlFor="email">Email Address</label>
              </div>
              <button
                type="submit"
                className="forgot-btn"
                disabled={lockSubmit}
              >
                {lockSubmit ? (
                  <span className="button-spinner"></span>
                ) : (
                  "Send OTP"
                )}
              </button>
            </>
          )}

          <div className="forgot-links">
            <Link to="/">← Back to Login</Link>
          </div>
        </form>
      </div>
    </div>
  );
}

//To change react port - set PORT=5000&&react-scripts start

import React, { useEffect, useState } from "react";
import { Toaster, toast } from "sonner";
import "./css/login.css";
import { Link, useNavigate } from "react-router-dom";
import SessionLocked from "./sessionLock";
import OfflinePage from "./offlinePage";
import API_URL from "../script";

export default function Login() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [hidePass, setHidePass] = useState(true);
  const [isLocked, setIsLocked] = useState(false);
  const [lockSubmit, setLockSubmit] = useState(false);

  //Checking Internet Status
  const [isInternet, setIsInternet] = useState(navigator.onLine);

  const navigate = useNavigate();

  //authenticate user
  useEffect(
    function () {
      if (!isInternet) return;
      async function authenticateUser() {
        try {
          const accessToken = await fetch(`${API_URL}/session`, {
            method: "GET",
            credentials: "include",
            headers: {
              "Content-Type": "application/json",
            },
          });
          const accessData = await accessToken.json();
          console.log(accessData);
          if (accessData.isAuthenticated) {
            navigate("/home");
          }
        } catch (error) {
          console.log(error);
        }
      }
      authenticateUser();
    },
    [navigate, isInternet],
  );

  //Checking user is Conneted to Internet
  useEffect(() => {
    function handleOnline() {
      setIsInternet(true);
    }

    function handleOffline() {
      setIsInternet(false);
    }

    window.addEventListener("online", handleOnline);
    window.addEventListener("offline", handleOffline);

    return () => {
      window.removeEventListener("online", handleOnline);
      window.removeEventListener("offline", handleOffline);
    };
  }, [isInternet]);

  //Submit Form
  const submitForm = async (e) => {
    e.preventDefault();

    if (!isInternet) return;

    if (!email.trim() || !password.trim()) {
      toast.error("Please fill all the required fields!");
      return;
    }

    setLockSubmit(true);

    try {
      const res = await fetch(`${API_URL}/login`, {
        method: "POST",
        credentials: "include",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          email,
          password,
        }),
      });

      const data = await res.json();
      console.log(data);

      if (data.status === "200") {
        toast.success("Login Successful!");

        setTimeout(() => {
          navigate("/home");
        }, 500);
      } else if (data.duplicateUser) {
        setIsLocked(true);
      } else if (data.status === "404") {
        toast.error(data.message);
        setLockSubmit(false);
      } else if (data.status === "401") {
        toast.error(data.message);
        setLockSubmit(false);
      } else {
        toast.error(data.message);
        setLockSubmit(false);
      }
    } catch (error) {
      console.error(error);
      toast.error("Something went wrong!");
      setLockSubmit(false);
    }
  };

  if (isLocked) {
    return <SessionLocked email={email} password={password} />;
  }

  if (!isInternet) {
    return <OfflinePage />;
  }

  return (
    <div className="login-page">
      <Toaster position="top-right" />

      <div className="container">
        <form className="login-form" onSubmit={submitForm}>
          <h2>Welcome Back 👋</h2>
          <p>Login to OneChat</p>

          <div className="input-group">
            <input
              type="email"
              id="email"
              placeholder=" "
              value={email}
              onChange={(e) => setEmail(e.target.value)}
            />
            <label htmlFor="email">Email Address</label>
          </div>

          <div className="input-group password-group">
            <input
              type={hidePass ? "password" : "text"}
              id="password"
              placeholder=" "
              value={password}
              onChange={(e) => setPassword(e.target.value)}
            />
            <label htmlFor="password">Password</label>

            <span id="togglePassword" onClick={() => setHidePass(!hidePass)}>
              {hidePass ? "🙈" : "👁️"}
            </span>
          </div>

          <button type="submit" disabled={lockSubmit}>
            {lockSubmit ? <span className="button-spinner"></span> : "Login"}
          </button>

          <div className="links">
            <Link to="/reset">Forgot Password?</Link>
            <Link to="/signup">Create Account</Link>
          </div>
        </form>
      </div>
    </div>
  );
}

import React from "react";
import { Route, Routes } from "react-router-dom";
import Login from "./Components/login";
import CreateAccount from "./Components/signup";
import ForgotPassword from "./Components/forgotPassword";
import Chat from "./Components/chatting";
import CreateNewPassword from "./Components/createNewPassword";

function App() {
  return (
    <div>
      <Routes>
        <Route path="/" element={<Login />} />
        <Route path="/signup" element={<CreateAccount />} />
        <Route path="/reset" element={<ForgotPassword />} />
        <Route path="/home" element={<Chat />} />
        <Route path="/updatePassword" element={<CreateNewPassword />} />
      </Routes>
    </div>
  );
}

export default App;

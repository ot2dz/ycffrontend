import React from "react";
import { Routes, Route } from "react-router-dom";
import Sidebar from "./components/Sidebar";
import Header from "./components/Header";
import Footer from "./components/Footer";
import Templates from "./pages/Templates";
import Posts from "./pages/Posts";
import Comments from "./pages/Comments";
import Messages from "./pages/Messages";
import Keywords from "./pages/Keywords";
import Login from "./pages/Login";
import ProtectedRoute from "./components/ProtectedRoute";
import "./styles/global.css";

function App() {
  return (
    <div className="app-container">
      <Header />
      <div className="main-content">
        <Sidebar />
        <div className="page-content">
          <Routes>
            <Route path="/login" element={<Login />} />

            {/* 🔹 المسارات المحمية لا يمكن الوصول إليها إلا بعد تسجيل الدخول */}
            <Route element={<ProtectedRoute />}>
              <Route path="/" element={<Templates />} />
              <Route path="/posts" element={<Posts />} />
              <Route path="/comments" element={<Comments />} />
              <Route path="/messages" element={<Messages />} />
              <Route path="/keywords" element={<Keywords />} />
            </Route>
          </Routes>
        </div>
      </div>
      <Footer />
    </div>
  );
}

export default App;

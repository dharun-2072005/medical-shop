import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";
import { useEffect, useState } from "react";

import Login from "./pages/Login";
import Dashboard from "./pages/Dashboard";
import Billing from "./pages/Billing";
import Products from "./pages/Products";
import Sidebar from "./components/Sidebar";
import Stock from "./pages/Stock";
import StockChart from "./pages/StockChart";
import EmployeeProducts from "./pages/EmployeeProducts";

export default function App() {
  const [auth, setAuth] = useState(false);
  const role = localStorage.getItem("role");

  useEffect(() => {
    if (localStorage.getItem("token")) setAuth(true);
  }, []);

  if (!auth) return <Login setAuth={setAuth} />;

  return (
    <BrowserRouter>
      <div style={{ display: "flex" }}>
        <Sidebar setAuth={setAuth} />

        <div style={{ flex: 1, padding: 20 }}>
          <Routes>
            {/* ADMIN ROUTES */}
            {role === "admin" && (
              <>
                <Route path="/dashboard" element={<Dashboard />} />
                <Route path="/products" element={<Products />} />
                <Route path="/stock-chart" element={<StockChart />} />
              </>
            )}

            {/* EMPLOYEE ROUTES */}
            {role === "employee" && (
              <Route path="/employee-products" element={<EmployeeProducts />} />
            )}

            {/* COMMON ROUTES */}
            <Route path="/billing" element={<Billing />} />
            <Route path="/stock" element={<Stock />} />

            {/* FALLBACK */}
            <Route
              path="*"
              element={
                <Navigate to={role === "admin" ? "/dashboard" : "/billing"} />
              }
            />
          </Routes>
        </div>
      </div>
    </BrowserRouter>
  );
}

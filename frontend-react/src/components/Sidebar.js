import { NavLink } from "react-router-dom";
import { MdDashboard, MdInventory, MdBarChart, MdLogout } from "react-icons/md";
import { FaCashRegister, FaBoxes } from "react-icons/fa";

export default function Sidebar({ setAuth }) {
  const role = localStorage.getItem("role");

  return (
    <div style={sidebar}>
      <h3 style={title}>
        {role === "admin" ? "Admin Panel" : "Employee Panel"}
      </h3>

      {/* ADMIN */}
      {role === "admin" && (
        <NavItem to="/dashboard" icon={<MdDashboard />} label="Dashboard" />
      )}

      {/* COMMON */}
      <NavItem to="/billing" icon={<FaCashRegister />} label="Billing" />
      <NavItem to="/stock" icon={<FaBoxes />} label="Stock" />
      {role === "employee" && (
        <NavItem
          to="/employee-products"
          icon={<MdInventory />}
          label="Add Product"
        />
      )}

      {/* ADMIN ONLY */}
      {role === "admin" && (
        <>
          <NavItem to="/products" icon={<MdInventory />} label="Products" />
          <NavItem
            to="/stock-chart"
            icon={<MdBarChart />}
            label="Stock Chart"
          />
        </>
      )}

      {/* LOGOUT */}
      <button
        style={logout}
        onClick={() => {
          localStorage.clear();
          setAuth(false);
        }}
      >
        <MdLogout /> Logout
      </button>
    </div>
  );
}

/* ===== NAV ITEM COMPONENT ===== */
function NavItem({ to, icon, label }) {
  return (
    <NavLink
      to={to}
      style={({ isActive }) => ({
        ...link,
        background: isActive ? "#1e40af" : "transparent",
      })}
    >
      <span style={{ fontSize: 18 }}>{icon}</span>
      <span>{label}</span>
    </NavLink>
  );
}

/* ===== STYLES ===== */

const sidebar = {
  width: 240,
  background: "#0f172a",
  color: "white",
  padding: 20,
  minHeight: "100vh",
  display: "flex",
  flexDirection: "column",
};

const title = {
  marginBottom: 25,
  fontSize: 18,
};

const link = {
  display: "flex",
  alignItems: "center",
  gap: 12,
  color: "white",
  textDecoration: "none",
  padding: "10px 12px",
  borderRadius: 6,
  marginBottom: 6,
  fontSize: 15,
};

const logout = {
  marginTop: "auto",
  padding: 12,
  background: "#ef4444",
  color: "white",
  border: "none",
  borderRadius: 6,
  cursor: "pointer",
  display: "flex",
  alignItems: "center",
  gap: 8,
  justifyContent: "center",
};

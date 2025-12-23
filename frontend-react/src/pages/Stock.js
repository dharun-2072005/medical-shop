import { useEffect, useState } from "react";
import API from "../api";
import { FaSearch, FaPlus, FaExclamationTriangle, FaBox, FaFilter } from "react-icons/fa";

export default function Stock() {
  const role = localStorage.getItem("role");
  const empBranch = localStorage.getItem("branch_id");

  const [products, setProducts] = useState([]);
  const [stock, setStock] = useState([]);
  const [filteredStock, setFilteredStock] = useState([]);
  const [branch, setBranch] = useState(empBranch || 1);
  const [productId, setProductId] = useState("");
  const [qty, setQty] = useState("");
  const [searchQuery, setSearchQuery] = useState("");
  const [branchFilter, setBranchFilter] = useState("all");
  const [lowStockFilter, setLowStockFilter] = useState(false);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    Promise.all([
      API.get("/products"),
      API.get("/stock")
    ])
      .then(([pRes, sRes]) => {
        setProducts(pRes.data);
        setStock(sRes.data);
        setFilteredStock(sRes.data);
        setLoading(false);
      })
      .catch(handleAuthError)
      .finally(() => setLoading(false));
  }, []);

  useEffect(() => {
    let filtered = [...stock];

    // Search filter
    if (searchQuery.trim() !== "") {
      filtered = filtered.filter(item =>
        item.product.toLowerCase().includes(searchQuery.toLowerCase()) ||
        item.branch.toLowerCase().includes(searchQuery.toLowerCase())
      );
    }

    // Branch filter
    if (branchFilter !== "all") {
      filtered = filtered.filter(item => item.branch === branchFilter);
    }

    // Low stock filter
    if (lowStockFilter) {
      filtered = filtered.filter(item => item.quantity < 10);
    }

    setFilteredStock(filtered);
  }, [searchQuery, branchFilter, lowStockFilter, stock]);

  const loadStock = () => {
    API.get("/stock")
      .then(res => {
        setStock(res.data);
        setFilteredStock(res.data);
      })
      .catch(handleAuthError);
  };

  const handleAuthError = (err) => {
    if (err.response?.status === 401 || err.response?.status === 403) {
      showToast("Session expired. Please login again.", "error");
      localStorage.clear();
      setTimeout(() => window.location.reload(), 2000);
    }
  };

  const showToast = (message, type = "success") => {
    const toast = document.createElement("div");
    toast.className = `toast toast-${type}`;
    toast.textContent = message;
    document.body.appendChild(toast);
    setTimeout(() => toast.classList.add("show"), 10);
    setTimeout(() => {
      toast.classList.remove("show");
      setTimeout(() => document.body.removeChild(toast), 300);
    }, 3000);
  };

  const addStock = () => {
    if (!productId || !qty) {
      showToast("Please fill all fields", "error");
      return;
    }

    if (Number(qty) <= 0) {
      showToast("Quantity must be greater than 0", "error");
      return;
    }

    API.post("/stock", {
      branch_id: role === "admin" ? branch : empBranch,
      product_id: productId,
      quantity: Number(qty)
    })
      .then(() => {
        showToast("Stock updated successfully!", "success");
        setQty("");
        setProductId("");
        loadStock();
      })
      .catch((err) => {
        if (err.response?.status === 400) {
          showToast(err.response.data?.message || "Invalid data", "error");
        } else {
          showToast("Failed to update stock", "error");
        }
      });
  };

  const getLowStockItems = () => {
    return stock.filter(item => item.quantity < 10);
  };

  const getStockStats = () => {
    const totalItems = stock.length;
    const lowStockCount = getLowStockItems().length;
    const totalQuantity = stock.reduce((sum, item) => sum + Number(item.quantity), 0);
    const uniqueProducts = new Set(stock.map(item => item.product)).size;

    return { totalItems, lowStockCount, totalQuantity, uniqueProducts };
  };

  const stats = getStockStats();

  if (loading) {
    return (
      <div style={styles.loadingContainer}>
        <div style={styles.spinner}></div>
        <p>Loading stock data...</p>
      </div>
    );
  }

  return (
    <div style={styles.container}>
      <div style={styles.header}>
        <h1 style={styles.title}>
          <FaBox style={{ marginRight: 10 }} />
          Stock Management
        </h1>
      </div>

      {/* Statistics Cards */}
      <div style={styles.statsGrid}>
        <div style={styles.statCard}>
          <div style={styles.statIcon} className="stat-blue">
            <FaBox />
          </div>
          <div style={styles.statContent}>
            <div style={styles.statValue}>{stats.totalItems}</div>
            <div style={styles.statLabel}>Total Stock Items</div>
          </div>
        </div>
        <div style={styles.statCard}>
          <div style={styles.statIcon} className="stat-green">
            <FaBox />
          </div>
          <div style={styles.statContent}>
            <div style={styles.statValue}>{stats.uniqueProducts}</div>
            <div style={styles.statLabel}>Unique Products</div>
          </div>
        </div>
        <div style={styles.statCard}>
          <div style={styles.statIcon} className="stat-purple">
            <FaBox />
          </div>
          <div style={styles.statContent}>
            <div style={styles.statValue}>{stats.totalQuantity}</div>
            <div style={styles.statLabel}>Total Quantity</div>
          </div>
        </div>
        <div style={styles.statCard}>
          <div style={styles.statIcon} className={stats.lowStockCount > 0 ? "stat-red" : "stat-gray"}>
            <FaExclamationTriangle />
          </div>
          <div style={styles.statContent}>
            <div style={styles.statValue}>{stats.lowStockCount}</div>
            <div style={styles.statLabel}>Low Stock Items</div>
          </div>
        </div>
      </div>

      {/* Low Stock Alert */}
      {stats.lowStockCount > 0 && (
        <div style={styles.alert}>
          <FaExclamationTriangle style={{ marginRight: 10 }} />
          <strong>Warning:</strong> {stats.lowStockCount} item(s) have low stock (less than 10 units)
        </div>
      )}

      {/* Add Stock Form (Admin & Employee) */}
      <div style={styles.card}>
        <h2 style={styles.cardTitle}>
          <FaPlus style={{ marginRight: 8 }} />
          Add / Update Stock
        </h2>
        <div style={styles.formGrid}>
          {role === "admin" && (
            <div style={styles.formGroup}>
              <label style={styles.label}>Branch</label>
              <select
                value={branch}
                onChange={(e) => setBranch(Number(e.target.value))}
                style={styles.select}
              >
                <option value={1}>Branch A</option>
                <option value={2}>Branch B</option>
                <option value={3}>Branch C</option>
              </select>
            </div>
          )}
          {role === "employee" && (
            <div style={styles.formGroup}>
              <label style={styles.label}>Branch</label>
              <div style={styles.infoBox}>
                <strong>Your Branch:</strong> Branch {empBranch}
              </div>
            </div>
          )}
            <div style={styles.formGroup}>
              <label style={styles.label}>Product</label>
              <select
                value={productId}
                onChange={(e) => setProductId(e.target.value)}
                style={styles.select}
              >
                <option value="">Select Product</option>
                {products.map(p => (
                  <option key={p.id} value={p.id}>
                    {p.name}
                  </option>
                ))}
              </select>
            </div>
            <div style={styles.formGroup}>
              <label style={styles.label}>Quantity</label>
              <input
                type="number"
                placeholder="Enter quantity"
                value={qty}
                onChange={(e) => setQty(e.target.value)}
                style={styles.input}
                min="1"
              />
            </div>
            <div style={styles.formGroup}>
              <label style={styles.label}>&nbsp;</label>
              <button onClick={addStock} style={styles.addButton}>
                <FaPlus /> Add Stock
              </button>
            </div>
          </div>
        </div>

      {/* Filters */}
      <div style={styles.card}>
        <div style={styles.filtersContainer}>
          <div style={styles.searchContainer}>
            <FaSearch style={styles.searchIcon} />
            <input
              type="text"
              placeholder="Search by product or branch..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              style={styles.searchInput}
            />
          </div>
          <div style={styles.filterGroup}>
            <FaFilter style={{ marginRight: 8, color: "#64748b" }} />
            <select
              value={branchFilter}
              onChange={(e) => setBranchFilter(e.target.value)}
              style={styles.filterSelect}
            >
              <option value="all">All Branches</option>
              <option value="Branch A">Branch A</option>
              <option value="Branch B">Branch B</option>
              <option value="Branch C">Branch C</option>
            </select>
            <label style={styles.checkboxLabel}>
              <input
                type="checkbox"
                checked={lowStockFilter}
                onChange={(e) => setLowStockFilter(e.target.checked)}
                style={styles.checkbox}
              />
              Show Low Stock Only
            </label>
          </div>
        </div>
      </div>

      {/* Stock Table */}
      <div style={styles.card}>
        <h2 style={styles.cardTitle}>Stock List</h2>
        {filteredStock.length === 0 ? (
          <div style={styles.emptyState}>
            <FaBox size={48} style={{ color: "#cbd5e1", marginBottom: 10 }} />
            <p>No stock data found</p>
            {searchQuery || branchFilter !== "all" || lowStockFilter ? (
              <button
                onClick={() => {
                  setSearchQuery("");
                  setBranchFilter("all");
                  setLowStockFilter(false);
                }}
                style={styles.clearButton}
              >
                Clear Filters
              </button>
            ) : null}
          </div>
        ) : (
          <div style={styles.tableContainer}>
            <table style={styles.table}>
              <thead>
                <tr>
                  <th style={styles.th}>Branch</th>
                  <th style={styles.th}>Product</th>
                  <th style={styles.th}>Quantity</th>
                  <th style={styles.th}>Status</th>
                </tr>
              </thead>
              <tbody>
                {filteredStock.map((item, index) => {
                  const isLowStock = item.quantity < 10;
                  return (
                    <tr key={index} style={isLowStock ? styles.lowStockRow : {}}>
                      <td style={styles.td}>
                        <span style={styles.branchBadge}>{item.branch}</span>
                      </td>
                      <td style={styles.td}>
                        <strong>{item.product}</strong>
                      </td>
                      <td style={styles.td}>
                        <span style={styles.quantityBadge}>{item.quantity}</span>
                      </td>
                      <td style={styles.td}>
                        {isLowStock ? (
                          <span style={styles.lowStockBadge}>
                            <FaExclamationTriangle /> Low Stock
                          </span>
                        ) : (
                          <span style={styles.inStockBadge}>In Stock</span>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}

const styles = {
  container: {
    padding: "20px",
    backgroundColor: "#f8fafc",
    minHeight: "100vh",
  },
  header: {
    marginBottom: "24px",
  },
  title: {
    fontSize: "28px",
    fontWeight: "bold",
    color: "#1e293b",
    display: "flex",
    alignItems: "center",
  },
  statsGrid: {
    display: "grid",
    gridTemplateColumns: "repeat(auto-fit, minmax(200px, 1fr))",
    gap: "20px",
    marginBottom: "24px",
  },
  statCard: {
    backgroundColor: "#ffffff",
    borderRadius: "12px",
    padding: "20px",
    display: "flex",
    alignItems: "center",
    gap: "16px",
    boxShadow: "0 1px 3px rgba(0,0,0,0.1)",
    transition: "transform 0.2s, box-shadow 0.2s",
  },
  statIcon: {
    width: "56px",
    height: "56px",
    borderRadius: "12px",
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    fontSize: "24px",
    color: "white",
  },
  statContent: {
    flex: 1,
  },
  statValue: {
    fontSize: "24px",
    fontWeight: "bold",
    color: "#1e293b",
    marginBottom: "4px",
  },
  statLabel: {
    fontSize: "14px",
    color: "#64748b",
  },
  alert: {
    backgroundColor: "#fef2f2",
    border: "1px solid #fecaca",
    color: "#991b1b",
    padding: "16px",
    borderRadius: "8px",
    marginBottom: "24px",
    display: "flex",
    alignItems: "center",
  },
  card: {
    backgroundColor: "#ffffff",
    borderRadius: "12px",
    padding: "24px",
    marginBottom: "24px",
    boxShadow: "0 1px 3px rgba(0,0,0,0.1)",
  },
  cardTitle: {
    fontSize: "20px",
    fontWeight: "600",
    color: "#1e293b",
    marginBottom: "20px",
    display: "flex",
    alignItems: "center",
  },
  formGrid: {
    display: "grid",
    gridTemplateColumns: "repeat(auto-fit, minmax(200px, 1fr))",
    gap: "16px",
    alignItems: "end",
  },
  formGroup: {
    display: "flex",
    flexDirection: "column",
  },
  label: {
    fontSize: "14px",
    fontWeight: "500",
    color: "#475569",
    marginBottom: "8px",
  },
  select: {
    padding: "10px",
    border: "2px solid #e2e8f0",
    borderRadius: "8px",
    fontSize: "14px",
    backgroundColor: "#fff",
    cursor: "pointer",
    outline: "none",
    transition: "border-color 0.2s",
  },
  input: {
    padding: "10px",
    border: "2px solid #e2e8f0",
    borderRadius: "8px",
    fontSize: "14px",
    outline: "none",
    transition: "border-color 0.2s",
  },
  addButton: {
    backgroundColor: "#059669",
    color: "white",
    border: "none",
    borderRadius: "8px",
    padding: "10px 20px",
    fontSize: "14px",
    fontWeight: "600",
    cursor: "pointer",
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    gap: "8px",
    transition: "background-color 0.2s",
  },
  infoCard: {
    backgroundColor: "#dbeafe",
    border: "1px solid #93c5fd",
    color: "#1e40af",
    padding: "16px",
    borderRadius: "8px",
    marginBottom: "24px",
  },
  infoBox: {
    backgroundColor: "#f8fafc",
    border: "1px solid #e2e8f0",
    padding: "12px",
    borderRadius: "8px",
    fontSize: "14px",
    color: "#475569",
  },
  filtersContainer: {
    display: "flex",
    flexDirection: "column",
    gap: "16px",
  },
  searchContainer: {
    position: "relative",
  },
  searchIcon: {
    position: "absolute",
    left: "12px",
    top: "50%",
    transform: "translateY(-50%)",
    color: "#64748b",
  },
  searchInput: {
    width: "100%",
    padding: "12px 12px 12px 40px",
    border: "2px solid #e2e8f0",
    borderRadius: "8px",
    fontSize: "14px",
    outline: "none",
    transition: "border-color 0.2s",
  },
  filterGroup: {
    display: "flex",
    alignItems: "center",
    gap: "16px",
    flexWrap: "wrap",
  },
  filterSelect: {
    padding: "10px",
    border: "2px solid #e2e8f0",
    borderRadius: "8px",
    fontSize: "14px",
    backgroundColor: "#fff",
    cursor: "pointer",
    outline: "none",
  },
  checkboxLabel: {
    display: "flex",
    alignItems: "center",
    gap: "8px",
    fontSize: "14px",
    color: "#475569",
    cursor: "pointer",
  },
  checkbox: {
    width: "18px",
    height: "18px",
    cursor: "pointer",
  },
  tableContainer: {
    overflowX: "auto",
  },
  table: {
    width: "100%",
    borderCollapse: "collapse",
  },
  th: {
    textAlign: "left",
    padding: "12px",
    borderBottom: "2px solid #e2e8f0",
    fontSize: "14px",
    fontWeight: "600",
    color: "#475569",
    backgroundColor: "#f8fafc",
  },
  td: {
    padding: "12px",
    borderBottom: "1px solid #e2e8f0",
    fontSize: "14px",
    color: "#1e293b",
  },
  lowStockRow: {
    backgroundColor: "#fef2f2",
  },
  branchBadge: {
    backgroundColor: "#dbeafe",
    color: "#1e40af",
    padding: "4px 12px",
    borderRadius: "12px",
    fontSize: "12px",
    fontWeight: "600",
  },
  quantityBadge: {
    backgroundColor: "#f1f5f9",
    color: "#1e293b",
    padding: "4px 12px",
    borderRadius: "12px",
    fontSize: "14px",
    fontWeight: "600",
  },
  lowStockBadge: {
    backgroundColor: "#fee2e2",
    color: "#991b1b",
    padding: "4px 12px",
    borderRadius: "12px",
    fontSize: "12px",
    fontWeight: "600",
    display: "inline-flex",
    alignItems: "center",
    gap: "4px",
  },
  inStockBadge: {
    backgroundColor: "#d1fae5",
    color: "#065f46",
    padding: "4px 12px",
    borderRadius: "12px",
    fontSize: "12px",
    fontWeight: "600",
  },
  emptyState: {
    textAlign: "center",
    padding: "60px 20px",
    color: "#64748b",
  },
  clearButton: {
    marginTop: "16px",
    padding: "8px 16px",
    backgroundColor: "#3b82f6",
    color: "white",
    border: "none",
    borderRadius: "6px",
    cursor: "pointer",
    fontSize: "14px",
  },
  loadingContainer: {
    display: "flex",
    flexDirection: "column",
    alignItems: "center",
    justifyContent: "center",
    minHeight: "60vh",
    gap: "16px",
  },
  spinner: {
    border: "4px solid #f3f4f6",
    borderTop: "4px solid #3b82f6",
    borderRadius: "50%",
    width: "40px",
    height: "40px",
    animation: "spin 1s linear infinite",
  },
};

// Add CSS for stat icon colors
if (typeof document !== 'undefined') {
  const styleSheet = document.createElement("style");
  styleSheet.type = "text/css";
  styleSheet.innerText = `
    .stat-blue { background: linear-gradient(135deg, #3b82f6 0%, #2563eb 100%); }
    .stat-green { background: linear-gradient(135deg, #10b981 0%, #059669 100%); }
    .stat-purple { background: linear-gradient(135deg, #8b5cf6 0%, #7c3aed 100%); }
    .stat-red { background: linear-gradient(135deg, #ef4444 0%, #dc2626 100%); }
    .stat-gray { background: linear-gradient(135deg, #6b7280 0%, #4b5563 100%); }
    @keyframes spin {
      0% { transform: rotate(0deg); }
      100% { transform: rotate(360deg); }
    }
  `;
  document.head.appendChild(styleSheet);
}

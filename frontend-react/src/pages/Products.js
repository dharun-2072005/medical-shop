import { useEffect, useState } from "react";
import API from "../api";
import { FaSearch, FaPlus, FaEdit, FaTrash, FaBox, FaFilter } from "react-icons/fa";

export default function Products() {
  const role = localStorage.getItem("role");

  const [products, setProducts] = useState([]);
  const [filteredProducts, setFilteredProducts] = useState([]);
  const [name, setName] = useState("");
  const [price, setPrice] = useState("");
  const [editingId, setEditingId] = useState(null);
  const [error, setError] = useState("");
  const [searchQuery, setSearchQuery] = useState("");
  const [viewMode, setViewMode] = useState("grid"); // 'grid' or 'list'
  const [sortBy, setSortBy] = useState("name"); // 'name' or 'price'
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadProducts();
  }, []);

  useEffect(() => {
    let filtered = [...products];

    // Search filter
    if (searchQuery.trim() !== "") {
      filtered = filtered.filter(p =>
        p.name.toLowerCase().includes(searchQuery.toLowerCase())
      );
    }

    // Sort
    filtered.sort((a, b) => {
      if (sortBy === "name") {
        return a.name.localeCompare(b.name);
      } else {
        return a.price - b.price;
      }
    });

    setFilteredProducts(filtered);
  }, [searchQuery, sortBy, products]);

  const loadProducts = () => {
    setLoading(true);
    API.get("/products")
      .then(res => {
        setProducts(res.data);
        setFilteredProducts(res.data);
        setLoading(false);
      })
      .catch(handleAuthError)
      .finally(() => setLoading(false));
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

  const saveProduct = () => {
    if (!name.trim() || !price) {
      setError("All fields are required");
      showToast("Please fill all fields", "error");
      return;
    }

    if (Number(price) <= 0) {
      setError("Price must be greater than 0");
      showToast("Price must be greater than 0", "error");
      return;
    }

    if (editingId) {
      // UPDATE
      API.put(`/products/${editingId}`, { name: name.trim(), price: Number(price) })
        .then(() => {
          showToast("Product updated successfully!", "success");
          resetForm();
          loadProducts();
        })
        .catch((err) => {
          handleAuthError(err);
          showToast("Failed to update product", "error");
        });
    } else {
      // ADD
      API.post("/products", { name: name.trim(), price: Number(price) })
        .then(() => {
          showToast("Product added successfully!", "success");
          resetForm();
          loadProducts();
        })
        .catch((err) => {
          handleAuthError(err);
          showToast("Failed to add product", "error");
        });
    }
  };

  const deleteProduct = (id, name) => {
    if (!window.confirm(`Are you sure you want to delete "${name}"?`)) return;

    API.delete(`/products/${id}`)
      .then(() => {
        showToast("Product deleted successfully!", "success");
        loadProducts();
      })
      .catch((err) => {
        handleAuthError(err);
        showToast("Failed to delete product", "error");
      });
  };

  const editProduct = (product) => {
    setEditingId(product.id);
    setName(product.name);
    setPrice(product.price);
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const resetForm = () => {
    setName("");
    setPrice("");
    setEditingId(null);
    setError("");
  };

  const getStats = () => {
    return {
      total: products.length,
      totalValue: products.reduce((sum, p) => sum + Number(p.price), 0),
      avgPrice: products.length > 0
        ? products.reduce((sum, p) => sum + Number(p.price), 0) / products.length
        : 0,
    };
  };

  const stats = getStats();

  if (loading) {
    return (
      <div style={styles.loadingContainer}>
        <div style={styles.spinner}></div>
        <p>Loading products...</p>
      </div>
    );
  }

  return (
    <div style={styles.container}>
      <div style={styles.header}>
        <h1 style={styles.title}>
          <FaBox style={{ marginRight: 10 }} />
          Products Management
        </h1>
      </div>

      {/* Statistics */}
      <div style={styles.statsGrid}>
        <div style={styles.statCard}>
          <div style={styles.statIcon} className="stat-blue">
            <FaBox />
          </div>
          <div style={styles.statContent}>
            <div style={styles.statValue}>{stats.total}</div>
            <div style={styles.statLabel}>Total Products</div>
          </div>
        </div>
        <div style={styles.statCard}>
          <div style={styles.statIcon} className="stat-green">
            ₹
          </div>
          <div style={styles.statContent}>
            <div style={styles.statValue}>₹{stats.totalValue.toFixed(2)}</div>
            <div style={styles.statLabel}>Total Value</div>
          </div>
        </div>
        <div style={styles.statCard}>
          <div style={styles.statIcon} className="stat-purple">
            ₹
          </div>
          <div style={styles.statContent}>
            <div style={styles.statValue}>₹{stats.avgPrice.toFixed(2)}</div>
            <div style={styles.statLabel}>Average Price</div>
          </div>
        </div>
      </div>

      {/* Admin Only: Add / Edit Form */}
      {role === "admin" && (
        <div style={styles.card}>
          <h2 style={styles.cardTitle}>
            {editingId ? (
              <>
                <FaEdit style={{ marginRight: 8 }} />
                Edit Product
              </>
            ) : (
              <>
                <FaPlus style={{ marginRight: 8 }} />
                Add New Product
              </>
            )}
          </h2>

          {error && (
            <div style={styles.errorAlert}>
              {error}
            </div>
          )}

          <div style={styles.formGrid}>
            <div style={styles.formGroup}>
              <label style={styles.label}>Product Name</label>
              <input
                type="text"
                placeholder="Enter product name"
                value={name}
                onChange={(e) => {
                  setName(e.target.value);
                  setError("");
                }}
                style={styles.input}
                maxLength={100}
              />
            </div>
            <div style={styles.formGroup}>
              <label style={styles.label}>Price (₹)</label>
              <input
                type="number"
                placeholder="Enter price"
                value={price}
                onChange={(e) => {
                  setPrice(e.target.value);
                  setError("");
                }}
                style={styles.input}
                min="0"
                step="0.01"
              />
            </div>
            <div style={styles.formGroup}>
              <label style={styles.label}>&nbsp;</label>
              <div style={styles.buttonGroup}>
                <button style={styles.saveButton} onClick={saveProduct}>
                  {editingId ? "Update Product" : "Add Product"}
                </button>
                {editingId && (
                  <button style={styles.cancelButton} onClick={resetForm}>
                    Cancel
                  </button>
                )}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Filters and View Controls */}
      <div style={styles.card}>
        <div style={styles.controlsContainer}>
          <div style={styles.searchContainer}>
            <FaSearch style={styles.searchIcon} />
            <input
              type="text"
              placeholder="Search products..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              style={styles.searchInput}
            />
          </div>
          <div style={styles.controlsRight}>
            <div style={styles.controlGroup}>
              <FaFilter style={{ marginRight: 8, color: "#64748b" }} />
              <select
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value)}
                style={styles.select}
              >
                <option value="name">Sort by Name</option>
                <option value="price">Sort by Price</option>
              </select>
            </div>
            <div style={styles.viewToggle}>
              <button
                onClick={() => setViewMode("grid")}
                style={{
                  ...styles.viewButton,
                  ...(viewMode === "grid" ? styles.viewButtonActive : {}),
                }}
              >
                Grid
              </button>
              <button
                onClick={() => setViewMode("list")}
                style={{
                  ...styles.viewButton,
                  ...(viewMode === "list" ? styles.viewButtonActive : {}),
                }}
              >
                List
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Products Display */}
      <div style={styles.card}>
        <div style={styles.productsHeader}>
          <h2 style={styles.cardTitle}>Products ({filteredProducts.length})</h2>
        </div>

        {filteredProducts.length === 0 ? (
          <div style={styles.emptyState}>
            <FaBox size={48} style={{ color: "#cbd5e1", marginBottom: 10 }} />
            <p>No products found</p>
            {searchQuery && (
              <button
                onClick={() => setSearchQuery("")}
                style={styles.clearButton}
              >
                Clear Search
              </button>
            )}
          </div>
        ) : viewMode === "grid" ? (
          <div style={styles.productsGrid}>
            {filteredProducts.map(product => (
              <div key={product.id} style={styles.productCard}>
                <div style={styles.productIcon}>
                  <FaBox />
                </div>
                <div style={styles.productInfo}>
                  <h3 style={styles.productName}>{product.name}</h3>
                  <div style={styles.productPrice}>₹{Number(product.price).toFixed(2)}</div>
                </div>
                {role === "admin" && (
                  <div style={styles.productActions}>
                    <button
                      onClick={() => editProduct(product)}
                      style={styles.editButton}
                      title="Edit"
                    >
                      <FaEdit />
                    </button>
                    <button
                      onClick={() => deleteProduct(product.id, product.name)}
                      style={styles.deleteButton}
                      title="Delete"
                    >
                      <FaTrash />
                    </button>
                  </div>
                )}
              </div>
            ))}
          </div>
        ) : (
          <div style={styles.tableContainer}>
            <table style={styles.table}>
              <thead>
                <tr>
                  <th style={styles.th}>Product Name</th>
                  <th style={styles.th}>Price</th>
                  {role === "admin" && <th style={styles.th}>Actions</th>}
                </tr>
              </thead>
              <tbody>
                {filteredProducts.map(product => (
                  <tr key={product.id}>
                    <td style={styles.td}>
                      <div style={styles.tableProductName}>
                        <FaBox style={{ marginRight: 8, color: "#64748b" }} />
                        {product.name}
                      </div>
                    </td>
                    <td style={styles.td}>
                      <span style={styles.priceBadge}>₹{Number(product.price).toFixed(2)}</span>
                    </td>
                    {role === "admin" && (
                      <td style={styles.td}>
                        <div style={styles.tableActions}>
                          <button
                            onClick={() => editProduct(product)}
                            style={styles.editButton}
                            title="Edit"
                          >
                            <FaEdit />
                          </button>
                          <button
                            onClick={() => deleteProduct(product.id, product.name)}
                            style={styles.deleteButton}
                            title="Delete"
                          >
                            <FaTrash />
                          </button>
                        </div>
                      </td>
                    )}
                  </tr>
                ))}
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
    fontWeight: "bold",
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
  errorAlert: {
    backgroundColor: "#fef2f2",
    border: "1px solid #fecaca",
    color: "#991b1b",
    padding: "12px",
    borderRadius: "8px",
    marginBottom: "20px",
    fontSize: "14px",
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
  input: {
    padding: "10px",
    border: "2px solid #e2e8f0",
    borderRadius: "8px",
    fontSize: "14px",
    outline: "none",
    transition: "border-color 0.2s",
  },
  buttonGroup: {
    display: "flex",
    gap: "12px",
  },
  saveButton: {
    backgroundColor: "#2563eb",
    color: "white",
    border: "none",
    borderRadius: "8px",
    padding: "10px 20px",
    fontSize: "14px",
    fontWeight: "600",
    cursor: "pointer",
    transition: "background-color 0.2s",
  },
  cancelButton: {
    backgroundColor: "#6b7280",
    color: "white",
    border: "none",
    borderRadius: "8px",
    padding: "10px 20px",
    fontSize: "14px",
    fontWeight: "600",
    cursor: "pointer",
    transition: "background-color 0.2s",
  },
  controlsContainer: {
    display: "flex",
    justifyContent: "space-between",
    alignItems: "center",
    gap: "16px",
    flexWrap: "wrap",
  },
  searchContainer: {
    position: "relative",
    flex: 1,
    minWidth: "250px",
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
  controlsRight: {
    display: "flex",
    alignItems: "center",
    gap: "16px",
  },
  controlGroup: {
    display: "flex",
    alignItems: "center",
  },
  select: {
    padding: "10px",
    border: "2px solid #e2e8f0",
    borderRadius: "8px",
    fontSize: "14px",
    backgroundColor: "#fff",
    cursor: "pointer",
    outline: "none",
  },
  viewToggle: {
    display: "flex",
    border: "2px solid #e2e8f0",
    borderRadius: "8px",
    overflow: "hidden",
  },
  viewButton: {
    padding: "10px 16px",
    border: "none",
    backgroundColor: "transparent",
    cursor: "pointer",
    fontSize: "14px",
    fontWeight: "500",
    color: "#64748b",
    transition: "all 0.2s",
  },
  viewButtonActive: {
    backgroundColor: "#3b82f6",
    color: "white",
  },
  productsHeader: {
    marginBottom: "20px",
  },
  productsGrid: {
    display: "grid",
    gridTemplateColumns: "repeat(auto-fill, minmax(250px, 1fr))",
    gap: "20px",
  },
  productCard: {
    backgroundColor: "#f8fafc",
    border: "2px solid #e2e8f0",
    borderRadius: "12px",
    padding: "20px",
    transition: "all 0.2s",
    display: "flex",
    flexDirection: "column",
    gap: "12px",
  },
  productIcon: {
    width: "48px",
    height: "48px",
    backgroundColor: "#dbeafe",
    borderRadius: "10px",
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    fontSize: "20px",
    color: "#3b82f6",
  },
  productInfo: {
    flex: 1,
  },
  productName: {
    fontSize: "16px",
    fontWeight: "600",
    color: "#1e293b",
    marginBottom: "8px",
  },
  productPrice: {
    fontSize: "20px",
    fontWeight: "bold",
    color: "#059669",
  },
  productActions: {
    display: "flex",
    gap: "8px",
    marginTop: "8px",
  },
  editButton: {
    backgroundColor: "#dbeafe",
    color: "#2563eb",
    border: "none",
    borderRadius: "6px",
    padding: "8px 12px",
    cursor: "pointer",
    fontSize: "14px",
    transition: "background-color 0.2s",
  },
  deleteButton: {
    backgroundColor: "#fee2e2",
    color: "#dc2626",
    border: "none",
    borderRadius: "6px",
    padding: "8px 12px",
    cursor: "pointer",
    fontSize: "14px",
    transition: "background-color 0.2s",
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
  tableProductName: {
    display: "flex",
    alignItems: "center",
    fontWeight: "500",
  },
  priceBadge: {
    backgroundColor: "#d1fae5",
    color: "#065f46",
    padding: "4px 12px",
    borderRadius: "12px",
    fontSize: "14px",
    fontWeight: "600",
  },
  tableActions: {
    display: "flex",
    gap: "8px",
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
    @keyframes spin {
      0% { transform: rotate(0deg); }
      100% { transform: rotate(360deg); }
    }
  `;
  document.head.appendChild(styleSheet);
}

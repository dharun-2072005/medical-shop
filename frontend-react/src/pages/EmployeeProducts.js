import { useState } from "react";
import API from "../api";
import { FaPlus, FaBox, FaCheckCircle } from "react-icons/fa";

export default function EmployeeProducts() {
  const [name, setName] = useState("");
  const [price, setPrice] = useState("");
  const [qty, setQty] = useState("");
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [loading, setLoading] = useState(false);

  const branchId = localStorage.getItem("branch_id");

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

  const addProduct = async () => {
    setError("");
    setSuccess("");

    if (!name.trim() || !price || !qty) {
      setError("All fields are required");
      showToast("Please fill all fields", "error");
      return;
    }

    if (Number(price) <= 0) {
      setError("Price must be greater than 0");
      showToast("Price must be greater than 0", "error");
      return;
    }

    if (Number(qty) <= 0) {
      setError("Quantity must be greater than 0");
      showToast("Quantity must be greater than 0", "error");
      return;
    }

    setLoading(true);

    try {
      await API.post("/employee-product", {
        name: name.trim(),
        price: Number(price),
        quantity: Number(qty),
      });

      setSuccess("Product added successfully and stock updated!");
      showToast("Product added successfully!", "success");
      setName("");
      setPrice("");
      setQty("");
    } catch (err) {
      if (err.response?.status === 403) {
        setError("Only employees can add products");
        showToast("Permission denied", "error");
      } else {
        setError("Failed to add product. Please try again.");
        showToast("Failed to add product", "error");
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <div style={styles.container}>
      <div style={styles.header}>
        <h1 style={styles.title}>
          <FaBox style={{ marginRight: 10 }} />
          Add Product
        </h1>
        <div style={styles.branchInfo}>
          <span style={styles.branchLabel}>Your Branch:</span>
          <span style={styles.branchValue}>Branch {branchId}</span>
        </div>
      </div>

      <div style={styles.card}>
        <div style={styles.cardHeader}>
          <h2 style={styles.cardTitle}>
            <FaPlus style={{ marginRight: 8 }} />
            Add New Product
          </h2>
          <p style={styles.cardDescription}>
            Add a new product to the system. The product will be automatically added to your branch's stock.
          </p>
        </div>

        {error && (
          <div style={styles.errorAlert}>
            {error}
          </div>
        )}

        {success && (
          <div style={styles.successAlert}>
            <FaCheckCircle style={{ marginRight: 8 }} />
            {success}
          </div>
        )}

        <div style={styles.form}>
          <div style={styles.formGroup}>
            <label style={styles.label}>
              Product Name <span style={styles.required}>*</span>
            </label>
            <input
              type="text"
              placeholder="Enter product name"
              value={name}
              onChange={(e) => {
                setName(e.target.value);
                setError("");
                setSuccess("");
              }}
              style={styles.input}
              maxLength={100}
            />
          </div>

          <div style={styles.formRow}>
            <div style={styles.formGroup}>
              <label style={styles.label}>
                Price (₹) <span style={styles.required}>*</span>
              </label>
              <input
                type="number"
                placeholder="0.00"
                value={price}
                onChange={(e) => {
                  setPrice(e.target.value);
                  setError("");
                  setSuccess("");
                }}
                style={styles.input}
                min="0"
                step="0.01"
              />
            </div>

            <div style={styles.formGroup}>
              <label style={styles.label}>
                Initial Stock Quantity <span style={styles.required}>*</span>
              </label>
              <input
                type="number"
                placeholder="0"
                value={qty}
                onChange={(e) => {
                  setQty(e.target.value);
                  setError("");
                  setSuccess("");
                }}
                style={styles.input}
                min="1"
              />
            </div>
          </div>

          <button
            onClick={addProduct}
            style={styles.submitButton}
            disabled={loading}
          >
            {loading ? (
              <>
                <div style={styles.spinner}></div>
                Adding...
              </>
            ) : (
              <>
                <FaPlus /> Add Product
              </>
            )}
          </button>
        </div>

        <div style={styles.infoBox}>
          <h3 style={styles.infoTitle}>Note:</h3>
          <ul style={styles.infoList}>
            <li>The product will be added to the global product list</li>
            <li>Initial stock will be added to your branch (Branch {branchId})</li>
            <li>You can manage stock later from the Stock page</li>
            <li>Only employees can add products this way</li>
          </ul>
        </div>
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
    display: "flex",
    justifyContent: "space-between",
    alignItems: "center",
    flexWrap: "wrap",
    gap: "16px",
  },
  title: {
    fontSize: "28px",
    fontWeight: "bold",
    color: "#1e293b",
    display: "flex",
    alignItems: "center",
    margin: 0,
  },
  branchInfo: {
    display: "flex",
    alignItems: "center",
    gap: "8px",
    backgroundColor: "#dbeafe",
    padding: "10px 16px",
    borderRadius: "8px",
  },
  branchLabel: {
    fontSize: "14px",
    color: "#475569",
  },
  branchValue: {
    fontSize: "16px",
    fontWeight: "600",
    color: "#1e40af",
  },
  card: {
    backgroundColor: "#ffffff",
    borderRadius: "12px",
    padding: "32px",
    boxShadow: "0 1px 3px rgba(0,0,0,0.1)",
    maxWidth: "800px",
    margin: "0 auto",
  },
  cardHeader: {
    marginBottom: "24px",
  },
  cardTitle: {
    fontSize: "24px",
    fontWeight: "600",
    color: "#1e293b",
    marginBottom: "8px",
    display: "flex",
    alignItems: "center",
  },
  cardDescription: {
    fontSize: "14px",
    color: "#64748b",
    lineHeight: "1.6",
  },
  errorAlert: {
    backgroundColor: "#fef2f2",
    border: "1px solid #fecaca",
    color: "#991b1b",
    padding: "12px 16px",
    borderRadius: "8px",
    marginBottom: "20px",
    fontSize: "14px",
  },
  successAlert: {
    backgroundColor: "#d1fae5",
    border: "1px solid #86efac",
    color: "#065f46",
    padding: "12px 16px",
    borderRadius: "8px",
    marginBottom: "20px",
    fontSize: "14px",
    display: "flex",
    alignItems: "center",
  },
  form: {
    display: "flex",
    flexDirection: "column",
    gap: "20px",
  },
  formRow: {
    display: "grid",
    gridTemplateColumns: "1fr 1fr",
    gap: "20px",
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
  required: {
    color: "#ef4444",
  },
  input: {
    padding: "12px",
    border: "2px solid #e2e8f0",
    borderRadius: "8px",
    fontSize: "16px",
    outline: "none",
    transition: "border-color 0.2s",
  },
  submitButton: {
    backgroundColor: "#059669",
    color: "white",
    border: "none",
    borderRadius: "8px",
    padding: "14px 24px",
    fontSize: "16px",
    fontWeight: "600",
    cursor: "pointer",
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    gap: "8px",
    transition: "background-color 0.2s",
    marginTop: "8px",
  },
  infoBox: {
    marginTop: "32px",
    padding: "20px",
    backgroundColor: "#f8fafc",
    borderRadius: "8px",
    border: "1px solid #e2e8f0",
  },
  infoTitle: {
    fontSize: "16px",
    fontWeight: "600",
    color: "#1e293b",
    marginBottom: "12px",
  },
  infoList: {
    margin: 0,
    paddingLeft: "20px",
    fontSize: "14px",
    color: "#475569",
    lineHeight: "1.8",
  },
  spinner: {
    border: "2px solid rgba(255,255,255,0.3)",
    borderTop: "2px solid white",
    borderRadius: "50%",
    width: "16px",
    height: "16px",
    animation: "spin 1s linear infinite",
  },
};

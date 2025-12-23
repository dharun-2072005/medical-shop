import { useEffect, useState } from "react";
import API from "../api";
import { FaSearch, FaPlus, FaMinus, FaTrash, FaPrint, FaShoppingCart, FaUser, FaPercent } from "react-icons/fa";

export default function Billing() {
  const [products, setProducts] = useState([]);
  const [filteredProducts, setFilteredProducts] = useState([]);
  const [cart, setCart] = useState([]);
  const [searchQuery, setSearchQuery] = useState("");
  const [customerName, setCustomerName] = useState("");
  const [customerPhone, setCustomerPhone] = useState("");
  const [discount, setDiscount] = useState(0);
  const [loading, setLoading] = useState(true);

  const role = localStorage.getItem("role");
  const branchFromToken = localStorage.getItem("branch_id");
  const [branch, setBranch] = useState(branchFromToken || 1);

  useEffect(() => {
    API.get("/products")
      .then(res => {
        setProducts(res.data);
        setFilteredProducts(res.data);
        setLoading(false);
      })
      .catch(handleAuthError);
  }, []);

  useEffect(() => {
    if (searchQuery.trim() === "") {
      setFilteredProducts(products);
    } else {
      const filtered = products.filter(p =>
        p.name.toLowerCase().includes(searchQuery.toLowerCase())
      );
      setFilteredProducts(filtered);
    }
  }, [searchQuery, products]);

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

  const addToCart = (product) => {
    const existing = cart.find(item => item.product_id === product.id);
    if (existing) {
      setCart(cart.map(item =>
        item.product_id === product.id
          ? { ...item, qty: item.qty + 1 }
          : item
      ));
    } else {
      setCart([...cart, {
        product_id: product.id,
        name: product.name,
        price: product.price,
        qty: 1
      }]);
    }
    showToast(`${product.name} added to cart`, "success");
  };

  const updateQty = (id, newQty) => {
    if (newQty <= 0) {
      setCart(cart.filter(item => item.product_id !== id));
    } else {
      setCart(cart.map(item =>
        item.product_id === id ? { ...item, qty: newQty } : item
      ));
    }
  };

  const removeFromCart = (id) => {
    setCart(cart.filter(item => item.product_id !== id));
    showToast("Item removed from cart", "info");
  };

  const subtotal = cart.reduce((sum, item) => sum + item.qty * item.price, 0);
  const discountAmount = (subtotal * discount) / 100;
  const total = subtotal - discountAmount;

  const submitBill = async () => {
    if (cart.length === 0) {
      showToast("Please add products to cart", "error");
      return;
    }

    try {
      // For admin, ensure branch_id is sent as number
      const payload = role === "admin"
        ? { branch_id: Number(branch), items: cart }
        : { items: cart };

      const response = await API.post("/bill", payload);
      showToast("Bill generated successfully!", "success");
      
      // Print bill - Commented out for now, can be enabled later
      // Uncomment the line below to enable printing
      // printBill();
      
      // Reset form
      setCart([]);
      setCustomerName("");
      setCustomerPhone("");
      setDiscount(0);
    } catch (err) {
      console.error("Bill generation error:", err);
      if (err.response?.status === 401 || err.response?.status === 403) {
        handleAuthError(err);
      } else {
        showToast(err.response?.data?.message || "Failed to generate bill", "error");
      }
    }
  };

  const printBill = () => {
    const printContent = `
      <html>
        <head>
          <title>Bill Receipt</title>
          <style>
            @media print {
              body { margin: 0; padding: 20px; font-family: Arial, sans-serif; }
              .no-print { display: none; }
            }
            body { font-family: Arial, sans-serif; padding: 20px; }
            .header { text-align: center; border-bottom: 2px solid #000; padding-bottom: 10px; margin-bottom: 20px; }
            .info { margin: 10px 0; }
            table { width: 100%; border-collapse: collapse; margin: 20px 0; }
            th, td { padding: 8px; text-align: left; border-bottom: 1px solid #ddd; }
            th { background-color: #f2f2f2; }
            .total { font-size: 18px; font-weight: bold; margin-top: 20px; }
            .footer { text-align: center; margin-top: 30px; padding-top: 20px; border-top: 1px solid #ddd; }
          </style>
        </head>
        <body>
          <div class="header">
            <h1>Medical Shop</h1>
            <p>Invoice Receipt</p>
          </div>
          <div class="info">
            <p><strong>Date:</strong> ${new Date().toLocaleString()}</p>
            ${customerName ? `<p><strong>Customer:</strong> ${customerName}</p>` : ''}
            ${customerPhone ? `<p><strong>Phone:</strong> ${customerPhone}</p>` : ''}
            <p><strong>Branch:</strong> Branch ${branch}</p>
          </div>
          <table>
            <thead>
              <tr>
                <th>Item</th>
                <th>Qty</th>
                <th>Price</th>
                <th>Total</th>
              </tr>
            </thead>
            <tbody>
              ${cart.map(item => `
                <tr>
                  <td>${item.name}</td>
                  <td>${item.qty}</td>
                  <td>₹${item.price}</td>
                  <td>₹${item.qty * item.price}</td>
                </tr>
              `).join('')}
            </tbody>
          </table>
          <div class="total">
            <p>Subtotal: ₹${subtotal.toFixed(2)}</p>
            ${discount > 0 ? `<p>Discount (${discount}%): -₹${discountAmount.toFixed(2)}</p>` : ''}
            <p>Total: ₹${total.toFixed(2)}</p>
          </div>
          <div class="footer">
            <p>Thank you for your purchase!</p>
            <p>Visit us again</p>
          </div>
        </body>
      </html>
    `;
    
    const printWindow = window.open('', '_blank');
    printWindow.document.write(printContent);
    printWindow.document.close();
    printWindow.focus();
    setTimeout(() => {
      printWindow.print();
      printWindow.close();
    }, 250);
  };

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
          <FaShoppingCart style={{ marginRight: 10 }} />
          Billing System
        </h1>
      </div>

      <div style={styles.mainLayout} className="billing-layout">
        {/* Left Side - Products */}
        <div style={styles.productsSection}>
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

          {role === "admin" && (
            <select
              value={branch}
              onChange={(e) => setBranch(Number(e.target.value))}
              style={styles.branchSelect}
            >
              <option value={1}>Branch A</option>
              <option value={2}>Branch B</option>
              <option value={3}>Branch C</option>
            </select>
          )}

          <div style={styles.productsGrid}>
            {filteredProducts.length === 0 ? (
              <div style={styles.emptyState}>
                <p>No products found</p>
              </div>
            ) : (
              filteredProducts.map(product => (
                <div
                  key={product.id}
                  style={styles.productCard}
                  onClick={() => addToCart(product)}
                >
                  <div style={styles.productName}>{product.name}</div>
                  <div style={styles.productPrice}>₹{product.price}</div>
                  <div style={styles.addButton}>
                    <FaPlus /> Add
                  </div>
                </div>
              ))
            )}
          </div>
        </div>

        {/* Right Side - Cart & Billing */}
        <div style={styles.cartSection}>
          <div style={styles.cartHeader}>
            <h2>Cart ({cart.length})</h2>
          </div>

          {/* Customer Details */}
          <div style={styles.customerSection}>
            <div style={styles.sectionTitle}>
              <FaUser /> Customer Details
            </div>
            <input
              type="text"
              placeholder="Customer Name (Optional)"
              value={customerName}
              onChange={(e) => setCustomerName(e.target.value)}
              style={styles.input}
            />
            <input
              type="tel"
              placeholder="Phone Number (Optional)"
              value={customerPhone}
              onChange={(e) => setCustomerPhone(e.target.value)}
              style={styles.input}
            />
          </div>

          {/* Cart Items */}
          <div style={styles.cartItems}>
            {cart.length === 0 ? (
              <div style={styles.emptyCart}>
                <FaShoppingCart size={48} style={{ color: "#cbd5e1", marginBottom: 10 }} />
                <p>Your cart is empty</p>
                <p style={{ fontSize: 14, color: "#64748b" }}>Add products to get started</p>
              </div>
            ) : (
              <div style={styles.cartTable}>
                <table style={styles.table}>
                  <thead>
                    <tr>
                      <th>Item</th>
                      <th>Qty</th>
                      <th>Price</th>
                      <th>Total</th>
                      <th></th>
                    </tr>
                  </thead>
                  <tbody>
                    {cart.map(item => (
                      <tr key={item.product_id}>
                        <td style={styles.tableCell}>{item.name}</td>
                        <td style={styles.tableCell}>
                          <div style={styles.qtyControls}>
                            <button
                              onClick={() => updateQty(item.product_id, item.qty - 1)}
                              style={styles.qtyButton}
                            >
                              <FaMinus />
                            </button>
                            <span style={styles.qtyValue}>{item.qty}</span>
                            <button
                              onClick={() => updateQty(item.product_id, item.qty + 1)}
                              style={styles.qtyButton}
                            >
                              <FaPlus />
                            </button>
                          </div>
                        </td>
                        <td style={styles.tableCell}>₹{item.price}</td>
                        <td style={styles.tableCell}>₹{(item.qty * item.price).toFixed(2)}</td>
                        <td style={styles.tableCell}>
                          <button
                            onClick={() => removeFromCart(item.product_id)}
                            style={styles.removeButton}
                            title="Remove"
                          >
                            <FaTrash />
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>

          {/* Discount */}
          <div style={styles.discountSection}>
            <div style={styles.sectionTitle}>
              <FaPercent /> Discount
            </div>
            <input
              type="number"
              placeholder="Discount %"
              value={discount}
              onChange={(e) => setDiscount(Math.max(0, Math.min(100, Number(e.target.value))))}
              style={styles.input}
              min="0"
              max="100"
            />
          </div>

          {/* Summary */}
          <div style={styles.summary}>
            <div style={styles.summaryRow}>
              <span>Subtotal:</span>
              <span>₹{subtotal.toFixed(2)}</span>
            </div>
            {discount > 0 && (
              <div style={styles.summaryRow}>
                <span>Discount ({discount}%):</span>
                <span style={{ color: "#10b981" }}>-₹{discountAmount.toFixed(2)}</span>
              </div>
            )}
            <div style={styles.summaryTotal}>
              <span>Total:</span>
              <span>₹{total.toFixed(2)}</span>
            </div>
          </div>

          {/* Actions */}
          <div style={styles.actions}>
            <button
              onClick={submitBill}
              style={styles.generateButton}
              disabled={cart.length === 0}
            >
              <FaPrint /> Generate & Print Bill
            </button>
          </div>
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
  },
  title: {
    fontSize: "28px",
    fontWeight: "bold",
    color: "#1e293b",
    display: "flex",
    alignItems: "center",
  },
  mainLayout: {
    display: "grid",
    gridTemplateColumns: "2fr 1fr",
    gap: "24px",
  },
  productsSection: {
    backgroundColor: "#ffffff",
    borderRadius: "12px",
    padding: "24px",
    boxShadow: "0 1px 3px rgba(0,0,0,0.1)",
  },
  searchContainer: {
    position: "relative",
    marginBottom: "20px",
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
    fontSize: "16px",
    outline: "none",
    transition: "border-color 0.2s",
  },
  branchSelect: {
    width: "100%",
    padding: "12px",
    border: "2px solid #e2e8f0",
    borderRadius: "8px",
    fontSize: "16px",
    marginBottom: "20px",
    backgroundColor: "#fff",
    cursor: "pointer",
  },
  productsGrid: {
    display: "grid",
    gridTemplateColumns: "repeat(auto-fill, minmax(150px, 1fr))",
    gap: "16px",
    maxHeight: "calc(100vh - 300px)",
    overflowY: "auto",
    padding: "4px",
  },
  productCard: {
    backgroundColor: "#f8fafc",
    border: "2px solid #e2e8f0",
    borderRadius: "10px",
    padding: "16px",
    cursor: "pointer",
    transition: "all 0.2s",
    textAlign: "center",
    display: "flex",
    flexDirection: "column",
    justifyContent: "space-between",
    minHeight: "120px",
  },
  productName: {
    fontSize: "14px",
    fontWeight: "600",
    color: "#1e293b",
    marginBottom: "8px",
  },
  productPrice: {
    fontSize: "18px",
    fontWeight: "bold",
    color: "#059669",
    marginBottom: "8px",
  },
  addButton: {
    backgroundColor: "#3b82f6",
    color: "white",
    padding: "6px 12px",
    borderRadius: "6px",
    fontSize: "12px",
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    gap: "4px",
    marginTop: "auto",
  },
  cartSection: {
    backgroundColor: "#ffffff",
    borderRadius: "12px",
    padding: "24px",
    boxShadow: "0 1px 3px rgba(0,0,0,0.1)",
    display: "flex",
    flexDirection: "column",
    maxHeight: "calc(100vh - 120px)",
  },
  cartHeader: {
    marginBottom: "20px",
    borderBottom: "2px solid #e2e8f0",
    paddingBottom: "12px",
  },
  customerSection: {
    marginBottom: "20px",
    paddingBottom: "20px",
    borderBottom: "1px solid #e2e8f0",
  },
  sectionTitle: {
    fontSize: "14px",
    fontWeight: "600",
    color: "#475569",
    marginBottom: "12px",
    display: "flex",
    alignItems: "center",
    gap: "8px",
  },
  input: {
    width: "100%",
    padding: "10px",
    border: "2px solid #e2e8f0",
    borderRadius: "8px",
    fontSize: "14px",
    marginBottom: "10px",
    outline: "none",
    transition: "border-color 0.2s",
  },
  cartItems: {
    flex: 1,
    overflowY: "auto",
    marginBottom: "20px",
  },
  emptyCart: {
    textAlign: "center",
    padding: "40px 20px",
    color: "#64748b",
  },
  cartTable: {
    overflowX: "auto",
  },
  table: {
    width: "100%",
    borderCollapse: "collapse",
  },
  tableCell: {
    padding: "12px 8px",
    borderBottom: "1px solid #e2e8f0",
    fontSize: "14px",
  },
  qtyControls: {
    display: "flex",
    alignItems: "center",
    gap: "8px",
  },
  qtyButton: {
    backgroundColor: "#f1f5f9",
    border: "1px solid #e2e8f0",
    borderRadius: "4px",
    width: "28px",
    height: "28px",
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    cursor: "pointer",
    fontSize: "12px",
  },
  qtyValue: {
    minWidth: "30px",
    textAlign: "center",
    fontWeight: "600",
  },
  removeButton: {
    backgroundColor: "#fee2e2",
    color: "#dc2626",
    border: "none",
    borderRadius: "4px",
    padding: "6px 10px",
    cursor: "pointer",
    fontSize: "12px",
  },
  discountSection: {
    marginBottom: "20px",
    paddingBottom: "20px",
    borderBottom: "1px solid #e2e8f0",
  },
  summary: {
    backgroundColor: "#f8fafc",
    borderRadius: "8px",
    padding: "16px",
    marginBottom: "20px",
  },
  summaryRow: {
    display: "flex",
    justifyContent: "space-between",
    marginBottom: "8px",
    fontSize: "14px",
    color: "#475569",
  },
  summaryTotal: {
    display: "flex",
    justifyContent: "space-between",
    fontSize: "20px",
    fontWeight: "bold",
    color: "#1e293b",
    paddingTop: "12px",
    borderTop: "2px solid #e2e8f0",
    marginTop: "12px",
  },
  actions: {
    display: "flex",
    gap: "12px",
  },
  generateButton: {
    flex: 1,
    backgroundColor: "#059669",
    color: "white",
    border: "none",
    borderRadius: "8px",
    padding: "14px 20px",
    fontSize: "16px",
    fontWeight: "600",
    cursor: "pointer",
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    gap: "8px",
    transition: "background-color 0.2s",
  },
  emptyState: {
    textAlign: "center",
    padding: "40px",
    color: "#64748b",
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


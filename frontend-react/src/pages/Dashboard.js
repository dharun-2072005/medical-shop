import { useEffect, useState } from "react";
import API from "../api";
import {
  FaChartLine,
  FaBox,
  FaDollarSign,
  FaExclamationTriangle,
  FaStore,
  FaHistory,
  FaFilter,
  FaDownload,
  FaCalendarAlt,
} from "react-icons/fa";
import {
  Chart as ChartJS,
  CategoryScale,
  LinearScale,
  BarElement,
  LineElement,
  PointElement,
  Tooltip,
  Legend,
  ArcElement,
} from "chart.js";
import { Bar, Line, Pie } from "react-chartjs-2";

ChartJS.register(
  CategoryScale,
  LinearScale,
  BarElement,
  LineElement,
  PointElement,
  Tooltip,
  Legend,
  ArcElement
);

export default function Dashboard() {
  const [loading, setLoading] = useState(true);
  const [stats, setStats] = useState({});
  const [revenue, setRevenue] = useState([]);
  const [totalStock, setTotalStock] = useState([]);
  const [productsDetails, setProductsDetails] = useState([]);
  const [salesHistory, setSalesHistory] = useState([]);
  const [revenueAnalytics, setRevenueAnalytics] = useState([]);
  const [lowStock, setLowStock] = useState([]);

  // Filters
  const [selectedBranch, setSelectedBranch] = useState("all");
  const [dateFilter, setDateFilter] = useState("today");
  const [analyticsPeriod, setAnalyticsPeriod] = useState("daily");

  useEffect(() => {
    loadDashboardData();
  }, [selectedBranch, dateFilter, analyticsPeriod]);

  const loadDashboardData = async () => {
    setLoading(true);
    try {
      const params = {};
      if (selectedBranch !== "all") {
        params.branch_id = selectedBranch;
      }
      const dateRange = getDateRange(dateFilter);
      if (dateRange.start_date) params.start_date = dateRange.start_date;
      if (dateRange.end_date) params.end_date = dateRange.end_date;
      params.limit = 50;

      const analyticsParams = {
        period: analyticsPeriod,
      };
      if (selectedBranch !== "all") {
        analyticsParams.branch_id = selectedBranch;
      }

      const [statsRes, revenueRes, stockRes, productsRes, historyRes, analyticsRes, lowStockRes] =
        await Promise.all([
          API.get("/dashboard-stats").catch(err => ({ data: {} })),
          API.get("/revenue").catch(err => ({ data: [] })),
          API.get("/total-stock").catch(err => ({ data: [] })),
          API.get("/products-details").catch(err => ({ data: [] })),
          API.get("/sales-history", { params }).catch(err => ({ data: [] })),
          API.get("/revenue-analytics", { params: analyticsParams }).catch(err => ({ data: [] })),
          API.get("/low-stock").catch(err => ({ data: [] })),
        ]);

      setStats(statsRes.data || {});
      setRevenue(revenueRes.data || []);
      setTotalStock(stockRes.data || []);
      setProductsDetails(productsRes.data || []);
      setSalesHistory(historyRes.data || []);
      setRevenueAnalytics(analyticsRes.data || []);
      setLowStock(lowStockRes.data || []);
    } catch (err) {
      console.error("Error loading dashboard:", err);
      showToast("Failed to load dashboard data. Please check your connection.", "error");
    } finally {
      setLoading(false);
    }
  };

  const getDateRange = (filter) => {
    const today = new Date();
    let startDate, endDate;

    switch (filter) {
      case "today":
        startDate = today.toISOString().split("T")[0];
        endDate = today.toISOString().split("T")[0];
        break;
      case "week":
        const weekAgo = new Date(today);
        weekAgo.setDate(today.getDate() - 7);
        startDate = weekAgo.toISOString().split("T")[0];
        endDate = today.toISOString().split("T")[0];
        break;
      case "month":
        const monthAgo = new Date(today);
        monthAgo.setMonth(today.getMonth() - 1);
        startDate = monthAgo.toISOString().split("T")[0];
        endDate = today.toISOString().split("T")[0];
        break;
      case "all":
      default:
        return {};
    }

    return { start_date: startDate, end_date: endDate };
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

  const totalRevenue = revenue.reduce((sum, r) => sum + Number(r.revenue || 0), 0);

  // Revenue Chart Data
  const revenueChartData = {
    labels: revenue.map((r) => r.branch),
    datasets: [
      {
        label: "Revenue (₹)",
        data: revenue.map((r) => Number(r.revenue || 0)),
        backgroundColor: [
          "rgba(59, 130, 246, 0.8)",
          "rgba(16, 185, 129, 0.8)",
          "rgba(139, 92, 246, 0.8)",
        ],
        borderColor: [
          "rgba(59, 130, 246, 1)",
          "rgba(16, 185, 129, 1)",
          "rgba(139, 92, 246, 1)",
        ],
        borderWidth: 2,
      },
    ],
  };

  // Stock Chart Data
  const stockChartData = {
    labels: totalStock.map((s) => s.branch),
    datasets: [
      {
        label: "Total Stock Quantity",
        data: totalStock.map((s) => Number(s.total_quantity || 0)),
        backgroundColor: [
          "rgba(59, 130, 246, 0.8)",
          "rgba(16, 185, 129, 0.8)",
          "rgba(139, 92, 246, 0.8)",
        ],
        borderColor: [
          "rgba(59, 130, 246, 1)",
          "rgba(16, 185, 129, 1)",
          "rgba(139, 92, 246, 1)",
        ],
        borderWidth: 2,
      },
    ],
  };

  // Revenue Analytics Line Chart
  const analyticsChartData = {
    labels: revenueAnalytics
      .map((a) => {
        if (analyticsPeriod === "daily") return a.period;
        if (analyticsPeriod === "weekly") return `Week ${a.period.split("-")[1]}`;
        return a.period;
      })
      .slice(0, 30)
      .reverse(),
    datasets: revenue
      .map((branch) => ({
        label: branch.branch,
        data: revenueAnalytics
          .filter((a) => a.branch === branch.branch)
          .map((a) => Number(a.revenue || 0))
          .slice(0, 30)
          .reverse(),
        borderColor:
          branch.branch === "Branch A"
            ? "rgba(59, 130, 246, 1)"
            : branch.branch === "Branch B"
            ? "rgba(16, 185, 129, 1)"
            : "rgba(139, 92, 246, 1)",
        backgroundColor:
          branch.branch === "Branch A"
            ? "rgba(59, 130, 246, 0.1)"
            : branch.branch === "Branch B"
            ? "rgba(16, 185, 129, 0.1)"
            : "rgba(139, 92, 246, 0.1)",
        tension: 0.4,
        fill: true,
      }))
      .filter((dataset) => dataset.data.length > 0),
  };

  const exportSalesHistory = () => {
    const csvContent =
      "Bill ID,Branch,Total,Items Count,Date\n" +
      salesHistory
        .map(
          (sale) =>
            `${sale.bill_id},${sale.branch},${sale.total},${sale.items_count},"${new Date(
              sale.created_at
            ).toLocaleString()}"`
        )
        .join("\n");

    const blob = new Blob([csvContent], { type: "text/csv" });
    const url = window.URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `sales-history-${new Date().toISOString().split("T")[0]}.csv`;
    a.click();
    window.URL.revokeObjectURL(url);
    showToast("Sales history exported successfully", "success");
  };

  if (loading) {
    return (
      <div style={styles.loadingContainer}>
        <div style={styles.spinner}></div>
        <p>Loading dashboard...</p>
      </div>
    );
  }

  return (
    <div style={styles.container}>
      <div style={styles.header}>
        <h1 style={styles.title}>
          <FaChartLine style={{ marginRight: 10 }} />
          Admin Dashboard
        </h1>
        <div style={styles.filters}>
          <select
            value={selectedBranch}
            onChange={(e) => setSelectedBranch(e.target.value)}
            style={styles.filterSelect}
          >
            <option value="all">All Branches</option>
            <option value="1">Branch A</option>
            <option value="2">Branch B</option>
            <option value="3">Branch C</option>
          </select>
          <select
            value={dateFilter}
            onChange={(e) => setDateFilter(e.target.value)}
            style={styles.filterSelect}
          >
            <option value="today">Today</option>
            <option value="week">Last 7 Days</option>
            <option value="month">Last 30 Days</option>
            <option value="all">All Time</option>
          </select>
        </div>
      </div>

      {/* Summary Statistics */}
      <div style={styles.statsGrid}>
        <StatCard
          icon={<FaDollarSign />}
          title="Total Revenue"
          value={`₹${Number(totalRevenue).toLocaleString("en-IN", {
            maximumFractionDigits: 2,
          })}`}
          color="blue"
          trend={revenue.length > 0 ? "+12%" : "0%"}
        />
        <StatCard
          icon={<FaBox />}
          title="Total Products"
          value={stats.total_products || 0}
          color="green"
        />
        <StatCard
          icon={<FaStore />}
          title="Total Bills"
          value={stats.total_bills || 0}
          color="purple"
        />
        <StatCard
          icon={<FaExclamationTriangle />}
          title="Low Stock Items"
          value={stats.low_stock_count || 0}
          color="red"
          alert={stats.low_stock_count > 0}
        />
        <StatCard
          icon={<FaBox />}
          title="Total Stock Quantity"
          value={Number(stats.total_stock_quantity || 0).toLocaleString("en-IN")}
          color="indigo"
        />
        <StatCard
          icon={<FaStore />}
          title="Active Branches"
          value={stats.active_branches || 0}
          color="teal"
        />
      </div>

      {/* Revenue by Branch */}
      <div style={styles.section}>
        <div style={styles.sectionHeader}>
          <h2 style={styles.sectionTitle}>
            <FaDollarSign style={{ marginRight: 8 }} />
            Revenue by Branch
          </h2>
        </div>
        <div style={styles.chartsGrid}>
          <div style={styles.chartCard}>
            <Bar
              data={revenueChartData}
              options={{
                responsive: true,
                plugins: {
                  legend: { display: false },
                  tooltip: {
                    callbacks: {
                      label: (context) => `₹${Number(context.parsed.y).toLocaleString("en-IN")}`,
                    },
                  },
                },
                scales: {
                  y: {
                    beginAtZero: true,
                    ticks: {
                      callback: (value) => `₹${Number(value).toLocaleString("en-IN")}`,
                    },
                  },
                },
              }}
            />
          </div>
          <div style={styles.revenueList}>
            {revenue.map((r) => (
              <div key={r.id} style={styles.revenueItem}>
                <div style={styles.revenueBranch}>{r.branch}</div>
                <div style={styles.revenueAmount}>
                  ₹{Number(r.revenue || 0).toLocaleString("en-IN", {
                    maximumFractionDigits: 2,
                  })}
                </div>
                <div style={styles.revenueBills}>{r.total_bills || 0} bills</div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Stock Overview */}
      <div style={styles.section}>
        <div style={styles.sectionHeader}>
          <h2 style={styles.sectionTitle}>
            <FaBox style={{ marginRight: 8 }} />
            Stock Overview
          </h2>
        </div>
        <div style={styles.chartsGrid}>
          <div style={styles.chartCard}>
            <Bar
              data={stockChartData}
              options={{
                responsive: true,
                plugins: {
                  legend: { display: false },
                },
                scales: {
                  y: {
                    beginAtZero: true,
                  },
                },
              }}
            />
          </div>
          <div style={styles.stockList}>
            {totalStock.map((s) => (
              <div key={s.branch_id} style={styles.stockItem}>
                <div style={styles.stockBranch}>{s.branch}</div>
                <div style={styles.stockDetails}>
                  <div>Total Quantity: <strong>{Number(s.total_quantity || 0).toLocaleString("en-IN")}</strong></div>
                  <div>Unique Products: <strong>{s.unique_products || 0}</strong></div>
                  <div>Stock Items: <strong>{s.stock_items || 0}</strong></div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Revenue Analytics */}
      <div style={styles.section}>
        <div style={styles.sectionHeader}>
          <h2 style={styles.sectionTitle}>
            <FaChartLine style={{ marginRight: 8 }} />
            Revenue Analytics
          </h2>
          <select
            value={analyticsPeriod}
            onChange={(e) => setAnalyticsPeriod(e.target.value)}
            style={styles.periodSelect}
          >
            <option value="daily">Daily</option>
            <option value="weekly">Weekly</option>
            <option value="monthly">Monthly</option>
          </select>
        </div>
        <div style={styles.chartCard}>
          <Line
            data={analyticsChartData}
            options={{
              responsive: true,
              plugins: {
                tooltip: {
                  callbacks: {
                    label: (context) =>
                      `${context.dataset.label}: ₹${Number(context.parsed.y).toLocaleString("en-IN")}`,
                  },
                },
              },
              scales: {
                y: {
                  beginAtZero: true,
                  ticks: {
                    callback: (value) => `₹${Number(value).toLocaleString("en-IN")}`,
                  },
                },
              },
            }}
          />
        </div>
      </div>

      {/* Product Details */}
      <div style={styles.section}>
        <div style={styles.sectionHeader}>
          <h2 style={styles.sectionTitle}>
            <FaBox style={{ marginRight: 8 }} />
            Product Details
          </h2>
        </div>
        <div style={styles.tableCard}>
          <div style={styles.tableContainer}>
            <table style={styles.table}>
              <thead>
                <tr>
                  <th style={styles.th}>Product Name</th>
                  <th style={styles.th}>Price</th>
                  <th style={styles.th}>Total Stock</th>
                  <th style={styles.th}>Branches with Stock</th>
                  <th style={styles.th}>Branch Details</th>
                </tr>
              </thead>
              <tbody>
                {productsDetails.slice(0, 20).map((product) => (
                  <tr key={product.id}>
                    <td style={styles.td}>
                      <strong>{product.product_name}</strong>
                    </td>
                    <td style={styles.td}>₹{Number(product.price).toFixed(2)}</td>
                    <td style={styles.td}>
                      <span style={styles.stockBadge}>
                        {Number(product.total_stock || 0).toLocaleString("en-IN")}
                      </span>
                    </td>
                    <td style={styles.td}>{product.branches_with_stock || 0}</td>
                    <td style={styles.td}>
                      <span style={styles.branchDetails}>
                        {product.branch_stock_details || "No stock"}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>

      {/* Sales History */}
      <div style={styles.section}>
        <div style={styles.sectionHeader}>
          <h2 style={styles.sectionTitle}>
            <FaHistory style={{ marginRight: 8 }} />
            Sales History
          </h2>
          <button onClick={exportSalesHistory} style={styles.exportButton}>
            <FaDownload /> Export CSV
          </button>
        </div>
        <div style={styles.tableCard}>
          <div style={styles.tableContainer}>
            <table style={styles.table}>
              <thead>
                <tr>
                  <th style={styles.th}>Bill ID</th>
                  <th style={styles.th}>Branch</th>
                  <th style={styles.th}>Total</th>
                  <th style={styles.th}>Items</th>
                  <th style={styles.th}>Date & Time</th>
                </tr>
              </thead>
              <tbody>
                {salesHistory.length === 0 ? (
                  <tr>
                    <td colSpan="5" style={styles.emptyCell}>
                      No sales history found
                    </td>
                  </tr>
                ) : (
                  salesHistory.map((sale) => (
                    <tr key={sale.bill_id}>
                      <td style={styles.td}>#{sale.bill_id}</td>
                      <td style={styles.td}>
                        <span style={styles.branchBadge}>{sale.branch}</span>
                      </td>
                      <td style={styles.td}>
                        <strong>₹{Number(sale.total).toFixed(2)}</strong>
                      </td>
                      <td style={styles.td}>{sale.items_count}</td>
                      <td style={styles.td}>
                        {new Date(sale.created_at).toLocaleString()}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      </div>

      {/* Low Stock Alerts */}
      {lowStock.length > 0 && (
        <div style={styles.section}>
          <div style={styles.sectionHeader}>
            <h2 style={styles.sectionTitle}>
              <FaExclamationTriangle style={{ marginRight: 8, color: "#ef4444" }} />
              Low Stock Alerts
            </h2>
          </div>
          <div style={styles.alertCard}>
            <div style={styles.alertGrid}>
              {lowStock.map((item, index) => (
                <div key={index} style={styles.alertItem}>
                  <div style={styles.alertBranch}>{item.branch}</div>
                  <div style={styles.alertProduct}>{item.product}</div>
                  <div style={styles.alertQuantity}>
                    Only <strong>{item.quantity}</strong> units left
                  </div>
                  <div style={styles.alertPrice}>Price: ₹{Number(item.price).toFixed(2)}</div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

function StatCard({ icon, title, value, color, trend, alert }) {
  const colorClasses = {
    blue: { bg: "#dbeafe", text: "#1e40af", icon: "#3b82f6" },
    green: { bg: "#d1fae5", text: "#065f46", icon: "#10b981" },
    purple: { bg: "#e9d5ff", text: "#6b21a8", icon: "#8b5cf6" },
    red: { bg: "#fee2e2", text: "#991b1b", icon: "#ef4444" },
    indigo: { bg: "#e0e7ff", text: "#3730a3", icon: "#6366f1" },
    teal: { bg: "#ccfbf1", text: "#134e4a", icon: "#14b8a6" },
  };

  const colors = colorClasses[color] || colorClasses.blue;

  return (
    <div style={styles.statCard}>
      <div style={{ ...styles.statIcon, backgroundColor: colors.bg, color: colors.icon }}>
        {icon}
      </div>
      <div style={styles.statContent}>
        <div style={styles.statTitle}>{title}</div>
        <div style={{ ...styles.statValue, color: colors.text }}>{value}</div>
        {trend && (
          <div style={styles.statTrend}>
            <span style={{ color: "#10b981" }}>{trend}</span>
          </div>
        )}
        {alert && (
          <div style={styles.statAlert}>
            <FaExclamationTriangle style={{ fontSize: 12, color: "#ef4444" }} /> Action Required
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
  filters: {
    display: "flex",
    gap: "12px",
    flexWrap: "wrap",
  },
  filterSelect: {
    padding: "10px 16px",
    border: "2px solid #e2e8f0",
    borderRadius: "8px",
    fontSize: "14px",
    backgroundColor: "#fff",
    cursor: "pointer",
    outline: "none",
  },
  statsGrid: {
    display: "grid",
    gridTemplateColumns: "repeat(auto-fit, minmax(250px, 1fr))",
    gap: "20px",
    marginBottom: "32px",
  },
  statCard: {
    backgroundColor: "#ffffff",
    borderRadius: "12px",
    padding: "24px",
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
  },
  statContent: {
    flex: 1,
  },
  statTitle: {
    fontSize: "14px",
    color: "#64748b",
    marginBottom: "4px",
  },
  statValue: {
    fontSize: "24px",
    fontWeight: "bold",
    marginBottom: "4px",
  },
  statTrend: {
    fontSize: "12px",
    marginTop: "4px",
  },
  statAlert: {
    fontSize: "12px",
    marginTop: "4px",
    display: "flex",
    alignItems: "center",
    gap: "4px",
    color: "#ef4444",
  },
  section: {
    marginBottom: "32px",
  },
  sectionHeader: {
    display: "flex",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: "20px",
  },
  sectionTitle: {
    fontSize: "20px",
    fontWeight: "600",
    color: "#1e293b",
    display: "flex",
    alignItems: "center",
    margin: 0,
  },
  periodSelect: {
    padding: "8px 12px",
    border: "2px solid #e2e8f0",
    borderRadius: "6px",
    fontSize: "14px",
    backgroundColor: "#fff",
    cursor: "pointer",
  },
  chartsGrid: {
    display: "grid",
    gridTemplateColumns: "2fr 1fr",
    gap: "24px",
  },
  chartCard: {
    backgroundColor: "#ffffff",
    borderRadius: "12px",
    padding: "24px",
    boxShadow: "0 1px 3px rgba(0,0,0,0.1)",
  },
  revenueList: {
    display: "flex",
    flexDirection: "column",
    gap: "12px",
  },
  revenueItem: {
    backgroundColor: "#ffffff",
    borderRadius: "8px",
    padding: "16px",
    boxShadow: "0 1px 3px rgba(0,0,0,0.1)",
  },
  revenueBranch: {
    fontSize: "14px",
    fontWeight: "600",
    color: "#475569",
    marginBottom: "8px",
  },
  revenueAmount: {
    fontSize: "20px",
    fontWeight: "bold",
    color: "#059669",
    marginBottom: "4px",
  },
  revenueBills: {
    fontSize: "12px",
    color: "#64748b",
  },
  stockList: {
    display: "flex",
    flexDirection: "column",
    gap: "12px",
  },
  stockItem: {
    backgroundColor: "#ffffff",
    borderRadius: "8px",
    padding: "16px",
    boxShadow: "0 1px 3px rgba(0,0,0,0.1)",
  },
  stockBranch: {
    fontSize: "14px",
    fontWeight: "600",
    color: "#475569",
    marginBottom: "8px",
  },
  stockDetails: {
    fontSize: "13px",
    color: "#64748b",
    lineHeight: "1.6",
  },
  tableCard: {
    backgroundColor: "#ffffff",
    borderRadius: "12px",
    padding: "24px",
    boxShadow: "0 1px 3px rgba(0,0,0,0.1)",
  },
  tableContainer: {
    overflowX: "auto",
    maxHeight: "500px",
    overflowY: "auto",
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
    position: "sticky",
    top: 0,
    zIndex: 10,
  },
  td: {
    padding: "12px",
    borderBottom: "1px solid #e2e8f0",
    fontSize: "14px",
    color: "#1e293b",
  },
  emptyCell: {
    textAlign: "center",
    padding: "40px",
    color: "#64748b",
  },
  stockBadge: {
    backgroundColor: "#d1fae5",
    color: "#065f46",
    padding: "4px 12px",
    borderRadius: "12px",
    fontSize: "13px",
    fontWeight: "600",
  },
  branchBadge: {
    backgroundColor: "#dbeafe",
    color: "#1e40af",
    padding: "4px 12px",
    borderRadius: "12px",
    fontSize: "12px",
    fontWeight: "600",
  },
  branchDetails: {
    fontSize: "12px",
    color: "#64748b",
  },
  exportButton: {
    backgroundColor: "#059669",
    color: "white",
    border: "none",
    borderRadius: "8px",
    padding: "10px 16px",
    fontSize: "14px",
    fontWeight: "600",
    cursor: "pointer",
    display: "flex",
    alignItems: "center",
    gap: "8px",
  },
  alertCard: {
    backgroundColor: "#ffffff",
    borderRadius: "12px",
    padding: "24px",
    boxShadow: "0 1px 3px rgba(0,0,0,0.1)",
  },
  alertGrid: {
    display: "grid",
    gridTemplateColumns: "repeat(auto-fill, minmax(250px, 1fr))",
    gap: "16px",
  },
  alertItem: {
    backgroundColor: "#fef2f2",
    border: "1px solid #fecaca",
    borderRadius: "8px",
    padding: "16px",
  },
  alertBranch: {
    fontSize: "12px",
    fontWeight: "600",
    color: "#991b1b",
    marginBottom: "8px",
  },
  alertProduct: {
    fontSize: "16px",
    fontWeight: "600",
    color: "#1e293b",
    marginBottom: "8px",
  },
  alertQuantity: {
    fontSize: "14px",
    color: "#dc2626",
    marginBottom: "4px",
  },
  alertPrice: {
    fontSize: "12px",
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

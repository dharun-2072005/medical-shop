import { FaPills, FaPrescriptionBottle, FaSyringe, FaHeartbeat, FaBandAid, FaCapsules } from "react-icons/fa";

// Medical product categories
export const MEDICAL_CATEGORIES = [
  { id: 1, name: "Tablets", icon: <FaPills />, color: "#3b82f6" },
  { id: 2, name: "Syrups", icon: <FaPrescriptionBottle />, color: "#10b981" },
  { id: 3, name: "Injections", icon: <FaSyringe />, color: "#ef4444" },
  { id: 4, name: "Capsules", icon: <FaCapsules />, color: "#8b5cf6" },
  { id: 5, name: "First Aid", icon: <FaBandAid />, color: "#f59e0b" },
  { id: 6, name: "Health Supplements", icon: <FaHeartbeat />, color: "#ec4899" },
];

// Prescription types
export const PRESCRIPTION_TYPES = {
  REQUIRED: "Prescription Required",
  NOT_REQUIRED: "Over the Counter",
};

// Stock status
export const STOCK_STATUS = {
  IN_STOCK: "In Stock",
  LOW_STOCK: "Low Stock",
  OUT_OF_STOCK: "Out of Stock",
};

// Bill status
export const BILL_STATUS = {
  PENDING: "Pending",
  COMPLETED: "Completed",
  CANCELLED: "Cancelled",
};

// Format currency
export const formatCurrency = (amount) => {
  return `₹${Number(amount).toLocaleString("en-IN", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;
};

// Format date
export const formatDate = (dateString) => {
  const date = new Date(dateString);
  return date.toLocaleDateString("en-IN", {
    year: "numeric",
    month: "short",
    day: "numeric",
  });
};

// Format datetime
export const formatDateTime = (dateString) => {
  const date = new Date(dateString);
  return date.toLocaleString("en-IN", {
    year: "numeric",
    month: "short",
    day: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
};

// Get stock status color
export const getStockStatusColor = (quantity, threshold = 10) => {
  if (quantity === 0) return "#ef4444"; // Red - Out of stock
  if (quantity < threshold) return "#f59e0b"; // Orange - Low stock
  return "#10b981"; // Green - In stock
};

// Get stock status text
export const getStockStatusText = (quantity, threshold = 10) => {
  if (quantity === 0) return STOCK_STATUS.OUT_OF_STOCK;
  if (quantity < threshold) return STOCK_STATUS.LOW_STOCK;
  return STOCK_STATUS.IN_STOCK;
};

// Validate phone number
export const validatePhone = (phone) => {
  const phoneRegex = /^[6-9]\d{9}$/;
  return phoneRegex.test(phone);
};

// Validate email
export const validateEmail = (email) => {
  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  return emailRegex.test(email);
};

// Calculate discount
export const calculateDiscount = (subtotal, discountPercent) => {
  const discountAmount = (subtotal * discountPercent) / 100;
  return {
    discountAmount,
    total: subtotal - discountAmount,
  };
};

// Calculate GST (if needed)
export const calculateGST = (amount, gstRate = 18) => {
  const gstAmount = (amount * gstRate) / 100;
  return {
    gstAmount,
    total: amount + gstAmount,
  };
};

// Generate bill number
export const generateBillNumber = (branchId, billId) => {
  const date = new Date();
  const year = date.getFullYear().toString().slice(-2);
  const month = String(date.getMonth() + 1).padStart(2, "0");
  return `BILL-${branchId}-${year}${month}-${String(billId).padStart(4, "0")}`;
};

// Medical shop hours
export const SHOP_HOURS = {
  OPEN: "09:00",
  CLOSE: "21:00",
};

// Check if shop is open
export const isShopOpen = () => {
  const now = new Date();
  const currentTime = `${String(now.getHours()).padStart(2, "0")}:${String(now.getMinutes()).padStart(2, "0")}`;
  return currentTime >= SHOP_HOURS.OPEN && currentTime <= SHOP_HOURS.CLOSE;
};

// Get greeting based on time
export const getGreeting = () => {
  const hour = new Date().getHours();
  if (hour < 12) return "Good Morning";
  if (hour < 17) return "Good Afternoon";
  if (hour < 21) return "Good Evening";
  return "Good Night";
};

// Export all utilities
export default {
  MEDICAL_CATEGORIES,
  PRESCRIPTION_TYPES,
  STOCK_STATUS,
  BILL_STATUS,
  formatCurrency,
  formatDate,
  formatDateTime,
  getStockStatusColor,
  getStockStatusText,
  validatePhone,
  validateEmail,
  calculateDiscount,
  calculateGST,
  generateBillNumber,
  SHOP_HOURS,
  isShopOpen,
  getGreeting,
};


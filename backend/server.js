const express = require("express");
const mysql = require("mysql2");
const cors = require("cors");
const jwt = require("jsonwebtoken");

const app = express();
app.use(cors());
app.use(express.json());

/* ================= CONFIG ================= */
const PORT = 5000;
const SECRET = "MEDICAL_SHOP_SECRET";

/* ================= MYSQL ================= */
const db = mysql.createConnection({
  host: "localhost",
  user: "root",
  password: "root",
  database: "medical_shop"
});

db.connect(err => {
  if (err) {
    console.error("MySQL connection failed:", err);
    process.exit(1);
  }
  console.log("MySQL Connected");
});

/* ================= AUTH ================= */
function verifyToken(req, res, next) {
  const token = req.headers.authorization;
  if (!token) return res.status(403).json({ message: "Token missing" });

  jwt.verify(token, SECRET, (err, user) => {
    if (err) return res.status(401).json({ message: "Invalid token" });
    req.user = user;
    next();
  });
}

/* ================= TEST ================= */
app.get("/", (req, res) => {
  res.send("Medical Shop Backend Running");
});

/* ================= LOGIN ================= */
app.post("/api/login", (req, res) => {
  const { username, password } = req.body;

  db.query(
    "SELECT * FROM users WHERE username=? AND password=?",
    [username, password],
    (err, r) => {
      if (err) return res.status(500).json(err);
      if (r.length === 0)
        return res.status(401).json({ message: "Invalid credentials" });

      const u = r[0];
      const token = jwt.sign(
        { id: u.id, role: u.role, branch_id: u.branch_id },
        SECRET,
        { expiresIn: "2h" }
      );

      res.json({
        token,
        role: u.role,
        branch_id: u.branch_id
      });
    }
  );
});

/* ================= PRODUCTS ================= */

// GET products (admin + employee)
app.get("/api/products", verifyToken, (req, res) => {
  db.query("SELECT * FROM products", (e, r) => {
    if (e) return res.status(500).json(e);
    res.json(r);
  });
});

// ADD product (admin only)
app.post("/api/products", verifyToken, (req, res) => {
  if (req.user.role !== "admin")
    return res.status(403).json({ message: "Admin only" });

  const { name, price } = req.body;
  db.query(
    "INSERT INTO products(name,price) VALUES(?,?)",
    [name, price],
    () => res.json({ message: "Product added" })
  );
});

// UPDATE product (admin only)
app.put("/api/products/:id", verifyToken, (req, res) => {
  if (req.user.role !== "admin")
    return res.status(403).json({ message: "Admin only" });

  const { name, price } = req.body;
  db.query(
    "UPDATE products SET name=?, price=? WHERE id=?",
    [name, price, req.params.id],
    () => res.json({ message: "Product updated" })
  );
});

// DELETE product (admin only)
app.delete("/api/products/:id", verifyToken, (req, res) => {
  if (req.user.role !== "admin")
    return res.status(403).json({ message: "Admin only" });

  db.query(
    "DELETE FROM products WHERE id=?",
    [req.params.id],
    () => res.json({ message: "Product deleted" })
  );
});

/* ================= STOCK ================= */

// GET stock
app.get("/api/stock", verifyToken, (req, res) => {
  const query =
    req.user.role === "admin"
      ? `SELECT b.name AS branch, p.name AS product, s.quantity
         FROM stock s
         JOIN branches b ON s.branch_id=b.id
         JOIN products p ON s.product_id=p.id`
      : `SELECT b.name AS branch, p.name AS product, s.quantity
         FROM stock s
         JOIN branches b ON s.branch_id=b.id
         JOIN products p ON s.product_id=p.id
         WHERE s.branch_id=?`;

  const params = req.user.role === "admin" ? [] : [req.user.branch_id];

  db.query(query, params, (err, result) => {
    if (err) return res.status(500).json(err);
    res.json(result);
  });
});

// ADD stock (admin and employee)
app.post("/api/stock", verifyToken, (req, res) => {
  const { branch_id, product_id, quantity } = req.body;
  
  // Employees can only update their own branch stock
  const finalBranchId = req.user.role === "admin" 
    ? branch_id 
    : req.user.branch_id;

  if (!finalBranchId || !product_id || quantity === undefined) {
    return res.status(400).json({ message: "Missing required fields" });
  }

  db.query(
    `INSERT INTO stock(branch_id,product_id,quantity)
     VALUES(?,?,?)
     ON DUPLICATE KEY UPDATE quantity=quantity+VALUES(quantity)`,
    [finalBranchId, product_id, quantity],
    (err) => {
      if (err) return res.status(500).json({ message: "Database error", error: err });
      res.json({ message: "Stock updated" });
    }
  );
});

/* ================= BILLING ================= */
app.post("/api/bill", verifyToken, (req, res) => {
  const branchId =
    req.user.role === "admin"
      ? req.body.branch_id
      : req.user.branch_id;

  if (!branchId) {
    return res.status(400).json({ message: "Branch ID is required" });
  }

  const { items } = req.body;
  
  if (!items || !Array.isArray(items) || items.length === 0) {
    return res.status(400).json({ message: "Items are required" });
  }

  const total = items.reduce((s, i) => s + i.qty * i.price, 0);

  db.query(
    "INSERT INTO bills(branch_id,total) VALUES(?,?)",
    [branchId, total],
    (err, bill) => {
      if (err) {
        console.error("Bill creation error:", err);
        return res.status(500).json({ message: "Failed to create bill", error: err });
      }

      let completed = 0;
      let errors = 0;

      items.forEach((i, index) => {
        // Insert bill item
        db.query(
          "INSERT INTO bill_items(bill_id,product_id,qty,price) VALUES(?,?,?,?)",
          [bill.insertId, i.product_id, i.qty, i.price],
          (err) => {
            if (err) {
              console.error("Bill item error:", err);
              errors++;
            } else {
              completed++;
            }

            // Update stock
            db.query(
              "UPDATE stock SET quantity=quantity-? WHERE branch_id=? AND product_id=?",
              [i.qty, branchId, i.product_id],
              (err) => {
                if (err) {
                  console.error("Stock update error:", err);
                }
              }
            );

            // If this is the last item, send response
            if (index === items.length - 1) {
              if (errors > 0) {
                return res.status(500).json({ 
                  message: "Bill created but some items failed", 
                  bill_id: bill.insertId,
                  total 
                });
              }
              res.json({ 
                message: "Bill created successfully", 
                bill_id: bill.insertId,
                total 
              });
            }
          }
        );
      });
    }
  );
});

/* ================= DASHBOARD ================= */

// Revenue by branch
app.get("/api/revenue", verifyToken, (req, res) => {
  if (req.user.role !== "admin")
    return res.status(403).json({ message: "Admin only" });

  db.query(
    `SELECT b.id, b.name AS branch, COALESCE(SUM(bl.total), 0) AS revenue, COUNT(bl.id) AS total_bills
     FROM branches b
     LEFT JOIN bills bl ON b.id = bl.branch_id
     GROUP BY b.id, b.name
     ORDER BY b.id`,
    (e, r) => {
      if (e) return res.status(500).json(e);
      res.json(r);
    }
  );
});

// Low stock alerts
app.get("/api/low-stock", verifyToken, (req, res) => {
  if (req.user.role !== "admin")
    return res.status(403).json({ message: "Admin only" });

  db.query(
    `SELECT b.name AS branch, p.name AS product, s.quantity, p.price
     FROM stock s
     JOIN branches b ON s.branch_id=b.id
     JOIN products p ON s.product_id=p.id
     WHERE s.quantity < 10
     ORDER BY s.quantity ASC`,
    (e, r) => {
      if (e) return res.status(500).json(e);
      res.json(r);
    }
  );
});

// Total stock across all branches
app.get("/api/total-stock", verifyToken, (req, res) => {
  if (req.user.role !== "admin")
    return res.status(403).json({ message: "Admin only" });

  db.query(
    `SELECT 
       b.id AS branch_id,
       b.name AS branch,
       COUNT(DISTINCT s.product_id) AS unique_products,
       SUM(s.quantity) AS total_quantity,
       COUNT(s.id) AS stock_items
     FROM branches b
     LEFT JOIN stock s ON b.id = s.branch_id
     GROUP BY b.id, b.name
     ORDER BY b.id`,
    (e, r) => {
      if (e) return res.status(500).json(e);
      res.json(r);
    }
  );
});

// Product details with stock across all branches
app.get("/api/products-details", verifyToken, (req, res) => {
  if (req.user.role !== "admin")
    return res.status(403).json({ message: "Admin only" });

  db.query(
    `SELECT 
       p.id,
       p.name AS product_name,
       p.price,
       SUM(s.quantity) AS total_stock,
       COUNT(DISTINCT s.branch_id) AS branches_with_stock,
       GROUP_CONCAT(
         CONCAT(b.name, ':', s.quantity) 
         ORDER BY b.name 
         SEPARATOR ', '
       ) AS branch_stock_details
     FROM products p
     LEFT JOIN stock s ON p.id = s.product_id
     LEFT JOIN branches b ON s.branch_id = b.id
     GROUP BY p.id, p.name, p.price
     ORDER BY p.name`,
    (e, r) => {
      if (e) return res.status(500).json(e);
      res.json(r);
    }
  );
});

// Sales history by branch (with date filtering)
app.get("/api/sales-history", verifyToken, (req, res) => {
  if (req.user.role !== "admin")
    return res.status(403).json({ message: "Admin only" });

  const { branch_id, start_date, end_date, limit = 100 } = req.query;
  let query = `
    SELECT 
      bl.id AS bill_id,
      b.name AS branch,
      bl.total,
      bl.created_at,
      COUNT(bi.id) AS items_count
    FROM bills bl
    JOIN branches b ON bl.branch_id = b.id
    LEFT JOIN bill_items bi ON bl.id = bi.bill_id
  `;
  
  const conditions = [];
  const params = [];

  if (branch_id) {
    conditions.push("bl.branch_id = ?");
    params.push(branch_id);
  }

  if (start_date) {
    conditions.push("DATE(bl.created_at) >= ?");
    params.push(start_date);
  }

  if (end_date) {
    conditions.push("DATE(bl.created_at) <= ?");
    params.push(end_date);
  }

  if (conditions.length > 0) {
    query += " WHERE " + conditions.join(" AND ");
  }

  query += `
    GROUP BY bl.id, b.name, bl.total, bl.created_at
    ORDER BY bl.created_at DESC
    LIMIT ?
  `;
  params.push(parseInt(limit));

  db.query(query, params, (e, r) => {
    if (e) return res.status(500).json(e);
    res.json(r);
  });
});

// Sales history details (bill items) for a specific bill
app.get("/api/sales-history/:billId", verifyToken, (req, res) => {
  if (req.user.role !== "admin")
    return res.status(403).json({ message: "Admin only" });

  const billId = req.params.billId;
  db.query(
    `SELECT 
       bi.id,
       p.name AS product_name,
       bi.qty,
       bi.price,
       (bi.qty * bi.price) AS subtotal
     FROM bill_items bi
     JOIN products p ON bi.product_id = p.id
     WHERE bi.bill_id = ?
     ORDER BY bi.id`,
    [billId],
    (e, r) => {
      if (e) return res.status(500).json(e);
      res.json(r);
    }
  );
});

// Daily/Weekly/Monthly revenue analytics
app.get("/api/revenue-analytics", verifyToken, (req, res) => {
  if (req.user.role !== "admin")
    return res.status(403).json({ message: "Admin only" });

  const { period = "daily", branch_id } = req.query;
  let dateFormat, groupBy;

  switch (period) {
    case "daily":
      dateFormat = "%Y-%m-%d";
      groupBy = "DATE(bl.created_at)";
      break;
    case "weekly":
      dateFormat = "%Y-%u";
      groupBy = "YEARWEEK(bl.created_at)";
      break;
    case "monthly":
      dateFormat = "%Y-%m";
      groupBy = "DATE_FORMAT(bl.created_at, '%Y-%m')";
      break;
    default:
      dateFormat = "%Y-%m-%d";
      groupBy = "DATE(bl.created_at)";
  }

  let query = `
    SELECT 
      ${groupBy} AS period,
      b.name AS branch,
      SUM(bl.total) AS revenue,
      COUNT(bl.id) AS bill_count
    FROM bills bl
    JOIN branches b ON bl.branch_id = b.id
  `;

  const params = [];
  if (branch_id) {
    query += " WHERE bl.branch_id = ?";
    params.push(branch_id);
  }

  query += `
    GROUP BY ${groupBy}, b.id, b.name
    ORDER BY period DESC, b.name
    LIMIT 30
  `;

  db.query(query, params, (e, r) => {
    if (e) return res.status(500).json(e);
    res.json(r);
  });
});

// Stock chart (total stock per branch)
app.get("/api/stock-chart", verifyToken, (req, res) => {
  if (req.user.role !== "admin")
    return res.status(403).json({ message: "Admin only" });

  db.query(
    `SELECT b.name AS branch, SUM(s.quantity) AS total_stock
     FROM stock s
     JOIN branches b ON s.branch_id=b.id
     GROUP BY b.id, b.name
     ORDER BY b.id`,
    (e, r) => {
      if (e) return res.status(500).json(e);
      res.json(r);
    }
  );
});

// Dashboard summary stats
app.get("/api/dashboard-stats", verifyToken, (req, res) => {
  if (req.user.role !== "admin")
    return res.status(403).json({ message: "Admin only" });

  db.query(
    `SELECT 
       (SELECT COUNT(*) FROM products) AS total_products,
       (SELECT COUNT(*) FROM bills) AS total_bills,
       (SELECT COALESCE(SUM(total), 0) FROM bills) AS total_revenue,
       (SELECT COUNT(*) FROM stock WHERE quantity < 10) AS low_stock_count,
       (SELECT COUNT(DISTINCT branch_id) FROM bills) AS active_branches,
       (SELECT COALESCE(SUM(quantity), 0) FROM stock) AS total_stock_quantity
     `,
    (e, r) => {
      if (e) return res.status(500).json(e);
      res.json(r[0] || {});
    }
  );
});

/* ================= EMPLOYEE ADD PRODUCT ================= */
app.post("/api/employee-product", verifyToken, (req, res) => {
  if (req.user.role !== "employee")
    return res.status(403).json({ message: "Employee only" });

  const { name, price, quantity } = req.body;
  const branchId = req.user.branch_id;

  db.query(
    "INSERT INTO products(name,price) VALUES(?,?)",
    [name, price],
    (err, result) => {
      if (err) return res.status(500).json(err);

      db.query(
        "INSERT INTO stock(branch_id,product_id,quantity) VALUES(?,?,?)",
        [branchId, result.insertId, quantity],
        () => res.json({ message: "Product added & stock updated" })
      );
    }
  );
});

/* ================= START ================= */
app.listen(PORT, () => {
  console.log(`Server running on port ${PORT}`);
});

CREATE DATABASE medical_shop;
USE medical_shop;

-- Branches
CREATE TABLE branches (
  id INT PRIMARY KEY AUTO_INCREMENT,
  name VARCHAR(50)
);

INSERT INTO branches (name) VALUES ('Branch A'), ('Branch B'), ('Branch C');

-- Products
CREATE TABLE products (
  id INT PRIMARY KEY AUTO_INCREMENT,
  name VARCHAR(100),
  price DECIMAL(10,2)
);

-- Stock per branch
CREATE TABLE stock (
  id INT PRIMARY KEY AUTO_INCREMENT,
  branch_id INT,
  product_id INT,
  quantity INT,
  FOREIGN KEY (branch_id) REFERENCES branches(id),
  FOREIGN KEY (product_id) REFERENCES products(id)
);

-- Bills
CREATE TABLE bills (
  id INT PRIMARY KEY AUTO_INCREMENT,
  branch_id INT,
  total DECIMAL(10,2),
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Bill items
CREATE TABLE bill_items (
  id INT PRIMARY KEY AUTO_INCREMENT,
  bill_id INT,
  product_id INT,
  qty INT,
  price DECIMAL(10,2),
  FOREIGN KEY (bill_id) REFERENCES bills(id)
);

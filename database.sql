CREATE DATABASE BetterToBuy;

USE BetterToBuy;


CREATE TABLE users (
  id INT PRIMARY KEY AUTO_INCREMENT,
  name VARCHAR(100),
  email VARCHAR(100) UNIQUE,
  password VARCHAR(100),
  phone VARCHAR(20),
  address TEXT
);


CREATE TABLE products (
  id INT PRIMARY KEY AUTO_INCREMENT,
  name VARCHAR(100),
  category VARCHAR(100),
  price DECIMAL(10,2),
  stock INT,
  description TEXT
);


CREATE TABLE orders (
  id INT PRIMARY KEY AUTO_INCREMENT,
  user_id INT,
  total_amount DECIMAL(10,2),
  status VARCHAR(50),
  FOREIGN KEY(user_id) REFERENCES users(id)
);

CREATE TABLE order_items (
  id INT PRIMARY KEY AUTO_INCREMENT,
  order_id INT NOT NULL,
  product_id INT NOT NULL,
  product_name VARCHAR(255) NOT NULL,
  price DECIMAL(10,2) NOT NULL,
  quantity INT NOT NULL DEFAULT 1,
  FOREIGN KEY(order_id) REFERENCES orders(id)
);


INSERT INTO products(name,category,price,stock,description)
VALUES
('iPhone 15','Electronics',80000,10,'Apple smartphone'),
('MacBook Air','Electronics',120000,5,'Apple laptop'),
('Nike Shoes','Fashion',5000,20,'Running shoes'),
('Headphones','Electronics',3000,15,'Bluetooth headphones'),
('Smart Watch','Electronics',7000,12,'Fitness smartwatch')
('Leather Jacket','Fashion',15000,8,'Genuine leather jacket'),
('Gaming Console','Electronics',40000,7,'Next-gen gaming console'),
('Sunglasses','Fashion',2000,25,'Stylish sunglasses'),
('Backpack','Fashion',3000,18,'Durable backpack'),
('Wireless Earbuds','Electronics',2500,30,'Noise-cancelling earbuds')
('4K TV','Electronics',50000,5,'Ultra HD television'),
('Coffee Maker','Home Appliances',8000,10,'Automatic coffee maker'),
('Blender','Home Appliances',4000,15,'High-speed blender'),
('Air Fryer','Home Appliances',6000,12,'Healthy cooking air fryer'),
('Vacuum Cleaner','Home Appliances',10000,8,'Powerful vacuum cleaner');
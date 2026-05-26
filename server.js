const express = require('express');
const cors = require('cors');
const bodyParser = require('body-parser');

const app = express();
const { dbPromise } = require('./db');

app.use(cors());
app.use(bodyParser.json());

async function initDatabase() {
  await dbPromise.query(`
    CREATE TABLE IF NOT EXISTS order_items (
      id INT PRIMARY KEY AUTO_INCREMENT,
      order_id INT NOT NULL,
      product_id INT NOT NULL,
      product_name VARCHAR(255) NOT NULL,
      price DECIMAL(10,2) NOT NULL,
      quantity INT NOT NULL DEFAULT 1,
      FOREIGN KEY (order_id) REFERENCES orders(id)
    )
  `);
}

function formatError(error) {
  const message = String(error?.message || '');

  if (error?.code === 'ER_DUP_ENTRY') {
    return { status: 409, body: { success: false, message: 'Email already exists.' } };
  }

  if (
    error?.code === 'ECONNREFUSED' ||
    error?.code === 'PROTOCOL_CONNECTION_LOST' ||
    message.includes('ECONNREFUSED') ||
    message.includes('PROTOCOL_CONNECTION_LOST')
  ) {
    return {
      status: 503,
      body: {
        success: false,
        message: 'Database connection unavailable. Start MySQL and import Backend/database.sql.'
      }
    };
  }

  return { status: 500, body: { success: false, message: 'Something went wrong.' } };
}

app.post('/register', async (req, res) => {
  try {
    const { name, email, password, phone, address } = req.body;

    const sql = `
      INSERT INTO users (name, email, password, phone, address)
      VALUES (?, ?, ?, ?, ?)
    `;

    await dbPromise.query(sql, [name, email, password, phone, address]);

    res.json({
      success: true,
      message: 'Registration Successful'
    });
  } catch (error) {
    console.error('REGISTER_ERR', error);
    const { status, body } = formatError(error);
    res.status(status).json(body);
  }
});

app.post('/login', async (req, res) => {
  try {
    const { email, password } = req.body;

    const sql = `
      SELECT id, name, email, phone, address
      FROM users
      WHERE email = ? AND password = ?
    `;

    const [rows] = await dbPromise.query(sql, [email, password]);

    if (rows.length === 0) {
      return res.status(401).json({
        success: false,
        message: 'Invalid Login'
      });
    }

    res.json({
      success: true,
      user: rows[0]
    });
  } catch (error) {
    const { status, body } = formatError(error);
    res.status(status).json(body);
  }
});

app.get('/products', async (req, res) => {
  try {
    const [rows] = await dbPromise.query('SELECT * FROM products');
    res.json(rows);
  } catch (error) {
    res.status(500).json([]);
  }
});

app.post('/orders', async (req, res) => {
  try {
    const { user_id, total_amount, status, items = [] } = req.body;
    const orderItems = Array.isArray(items) ? items : [];

    await dbPromise.query('START TRANSACTION');

    try {
      const [orderResult] = await dbPromise.query(
        'INSERT INTO orders (user_id, total_amount, status) VALUES (?, ?, ?)',
        [user_id, total_amount, status]
      );

      const orderId = orderResult.insertId;

      for (const item of orderItems) {
        await dbPromise.query(
          'INSERT INTO order_items (order_id, product_id, product_name, price, quantity) VALUES (?, ?, ?, ?, ?)',
          [
            orderId,
            Number(item.id || item.product_id || 0),
            item.name || item.product_name || 'Product',
            Number(item.price || 0),
            Number(item.quantity || 1)
          ]
        );
      }

      await dbPromise.query('COMMIT');

      res.json({
        message: 'Order Placed Successfully'
      });
    } catch (error) {
      await dbPromise.query('ROLLBACK');
      throw error;
    }
  } catch (error) {
    const { status, body } = formatError(error);
    res.status(status).json(body);
  }
});

app.get('/track-order/:id', async (req, res) => {
  try {
    const orderId = Number(req.params.id);

    if (!Number.isInteger(orderId) || orderId <= 0) {
      return res.status(404).json({
        message: 'Order not found.'
      });
    }

    const [rows] = await dbPromise.query(`
      SELECT
        o.id,
        o.user_id,
        o.total_amount,
        o.status,
        u.name AS user_name,
        u.email,
        u.phone,
        u.address
      FROM orders o
      LEFT JOIN users u ON u.id = o.user_id
      WHERE o.id = ?
    `, [orderId]);

    if (rows.length === 0) {
      return res.status(404).json({
        message: 'Order not found.'
      });
    }

    const [items] = await dbPromise.query(
      'SELECT product_id, product_name, price, quantity FROM order_items WHERE order_id = ? ORDER BY id ASC',
      [orderId]
    );

    res.json({
      ...rows[0],
      products: items
    });
  } catch (error) {
    res.status(500).json({
      message: 'Something went wrong.'
    });
  }
});

app.get('/orders/:id', async (req, res) => {
  try {
    const userId = req.params.id;
    const [rows] = await dbPromise.query('SELECT * FROM orders WHERE user_id = ? ORDER BY id DESC', [userId]);
    res.json(rows);
  } catch (error) {
    res.status(500).json([]);
  }
});

async function startServer() {
  await initDatabase();

  app.listen(5002, () => {
    console.log('Server Running On Port 5002');
  });
}

startServer().catch((error) => {
  console.error('Failed to start server', error);
  process.exit(1);
});
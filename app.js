require('dotenv').config();
const express = require('express');
const db = require('./db');
const clientRoutes = require('./server/routes/clientRoutes');
const appointmentRoutes = require('./server/routes/appointmentRoutes');
const userRoutes = require('./server/routes/userRoutes');
const hourRoutes = require('./server/routes/hourRoutes');
const reportRoutes = require('./server/routes/reportRoutes');
const path = require('path');
const cors = require('cors');
const cookieParser = require('cookie-parser');
const bcrypt = require('bcryptjs');

const app = express();
const PORT = process.env.PORT || 3000;

// Criar utilizador admin automaticamente
async function createAdminUser() {
  const saltRounds = 10;
  const adminPassword = 'Admin@1234'; // Password segura por defeito

  try {
    const hash = await bcrypt.hash(adminPassword, saltRounds);

    const [rows] = await db.query("SELECT id FROM users WHERE username = ?", ['admin']);
    if (rows.length === 0) {
      await db.query(
        `INSERT INTO users (name, username, password, role) 
         VALUES (?, ?, ?, ?)`,
        ['Administrador', 'admin', hash, 'admin']
      );
      console.log('Utilizador admin criado com sucesso');
    }
  } catch (err) {
    console.error('Erro ao criar utilizador admin:', err);
  }
}

// Middleware
app.use(express.json());
app.use(cookieParser());
app.use(cors({
    origin: 'http://localhost:3000', // Assuming frontend runs on port 3000
    credentials: true
}));
app.use(express.static(path.join(__dirname, 'public')));
app.use('/assets', express.static(path.join(__dirname, 'assets')));

// Database setup
(async () => {
  try {
    await db.query(`
      CREATE TABLE IF NOT EXISTS users (
          id INT AUTO_INCREMENT PRIMARY KEY,
          name VARCHAR(255) NOT NULL,
          username VARCHAR(255) UNIQUE NOT NULL,
          password VARCHAR(255) NOT NULL,
          role ENUM('admin', 'staff') NOT NULL DEFAULT 'staff',
          created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
          updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
      )
    `);
    await db.query(`
      CREATE TABLE IF NOT EXISTS user_permissions (
          id INT AUTO_INCREMENT PRIMARY KEY,
          user_id INT NOT NULL,
          permission VARCHAR(255) NOT NULL,
          FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
      )
    `);
    await db.query(`
      CREATE TABLE IF NOT EXISTS clients (
          id INT AUTO_INCREMENT PRIMARY KEY,
          name VARCHAR(255) NOT NULL,
          client_code VARCHAR(100) UNIQUE,
          nif VARCHAR(50),
          contact VARCHAR(255),
          address VARCHAR(255),
          email VARCHAR(255),
          created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
          updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
      )
    `);
    await db.query(`
      CREATE TABLE IF NOT EXISTS appointments (
          id INT AUTO_INCREMENT PRIMARY KEY,
          user_id INT NOT NULL,
          client_id INT,
          date DATE NOT NULL,
          time TIME NOT NULL,
          name VARCHAR(255),
          destination VARCHAR(255),
          description TEXT,
          created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
          updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
          FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
          FOREIGN KEY (client_id) REFERENCES clients(id) ON DELETE SET NULL
      )
    `);
    await db.query(`
      CREATE TABLE IF NOT EXISTS hours (
          id INT AUTO_INCREMENT PRIMARY KEY,
          user_id INT NOT NULL,
          date DATE NOT NULL,
          start_time TIME,
          end_time TIME,
          breaks TEXT,
          total_hours FLOAT NOT NULL,
          overtime_hours FLOAT NOT NULL,
          is_weekend BOOLEAN NOT NULL,
          created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
          updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
          FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
      )
    `);
    await createAdminUser();
  } catch (err) {
    console.error('Error creating tables:', err.message);
  }
})();

// Make db available in routes
app.use((req, res, next) => {
    req.db = db;
    next();
});

// API Routes
app.use('/api/clients', clientRoutes);
app.use('/api/appointments', appointmentRoutes);
app.use('/api/users', userRoutes);
app.use('/api/hours', hourRoutes);
app.use('/api/reports', reportRoutes);

// Dashboard route
app.get('/api/dashboard', async (req, res) => {
    const dashboardData = {
        activeClients: 0,
        activeEmployees: 0
    };

    try {
        const [clientsResult] = await req.db.query(`SELECT COUNT(*) as count FROM clients`);
        dashboardData.activeClients = clientsResult[0].count;

        const [employeesResult] = await req.db.query(`SELECT COUNT(*) as count FROM users WHERE role = ?`, ['staff']);
        dashboardData.activeEmployees = employeesResult[0].count;

        res.json({ success: true, data: dashboardData });
    } catch (err) {
        res.status(500).json({ success: false, message: 'Error fetching dashboard data', error: err.message });
    }
});

/*
// Serve styles.css explicitly
app.get('/styles.css', (req, res) => {
    res.sendFile(path.join(__dirname, 'styles.css'));
});

// Serve script.js explicitly
app.get('/script.js', (req, res) => {
    res.sendFile(path.join(__dirname, 'script.js'));
});
*/

// Test route to verify server accessibility
app.get('/test', (req, res) => {
    res.send('Server is reachable');
});

// Frontend route
app.get('/', (req, res) => {
    res.sendFile(path.join(__dirname, 'index.html'));
});

// Error handling middleware
app.use((err, req, res, next) => {
    console.error(err.stack);
    res.status(500).json({ 
        success: false, 
        message: 'Erro interno do servidor' 
    });
});

// Start the server
app.listen(PORT, () => {
    console.log(`Server is running on http://localhost:${PORT}`);
});

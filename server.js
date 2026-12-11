const express = require('express');
const cors = require('cors');
const bodyParser = require('body-parser');
const fileUpload = require('express-fileupload');
const path = require('path');
const db = require('./database');
const dataProtection = require('./data-protection');
const authRoutes = require('./routes/auth');
const userRoutes = require('./routes/user');
const dashboardRoutes = require('./routes/dashboard');
const salesRoutes = require('./routes/sales');
const purchaseRoutes = require('./routes/purchase');
const customerRoutes = require('./routes/customer');
const supplierRoutes = require('./routes/supplier');
const expenseRoutes = require('./routes/expense');
const inventoryRoutes = require('./routes/inventory');
const reportRoutes = require('./routes/report');
const backupRoutes = require('./routes/backup');
const businessRoutes = require('./routes/business');
const godownRoutes = require('./routes/godown');
const notificationsRoutes = require('./routes/notifications');
const activityLogRoutes = require('./routes/activity-log');
const { verifyToken } = require('./middleware/auth');

const app = express();

app.use(cors());
app.use(bodyParser.json({ limit: '50mb' }));
app.use(bodyParser.urlencoded({ limit: '50mb', extended: true }));
app.use(fileUpload({ limits: { fileSize: 100 * 1024 * 1024 } }));

// Data protection and database status on startup
console.log('\n=== APPLICATION STARTUP ===');
console.log('Node Environment:', process.env.NODE_ENV || 'development');
console.log('Database Path Set:', !!process.env.DATABASE_PATH, process.env.DATABASE_PATH || '(using default)');

// Initialize database module to ensure paths are set up
const dbConfig = {
  path: db.dbPath,
  getPersistentPath: db.getDatabasePath
};
console.log('Database Location:', dbConfig.path);

console.log('\n=== DATA PROTECTION SYSTEM ===');
const dbStatus = dataProtection.verifyDatabase();
console.log('Database Exists:', dbStatus.exists);
console.log('Database Valid:', dbStatus.valid);
if (dbStatus.size) console.log('Database Size:', dbStatus.size, 'bytes');
if (dbStatus.lastModified) console.log('Last Modified:', dbStatus.lastModified);

// Create automatic backup on startup
dataProtection.createBackup('startup');

// Clean up old backups, keeping last 10
dataProtection.cleanupOldBackups(10);

console.log('Available Backups:', dataProtection.listBackups().length);
console.log('==============================\n');

// Run safe migrations first, then initialize database, then start server
async function startServer() {
  try {
    console.log('[Startup] Running schema migrations...');
    await db.runSafeMigrations();
    console.log('[Startup] Migrations completed\n');

    console.log('[Startup] Initializing database...');
    await db.initialize();
    console.log('[Startup] Database initialized successfully\n');

    // Now start listening for requests
    const PORT = process.env.PORT || 5000;
    app.listen(PORT, () => {
      console.log(`Server running on http://localhost:${PORT}`);
    });
  } catch (err) {
    console.error('[Startup] FATAL ERROR:', err);
    process.exit(1);
  }
}

startServer();

// API Routes
app.use('/api/auth', authRoutes);
app.use('/api/user', userRoutes);
app.use('/api/dashboard', verifyToken, dashboardRoutes);
app.use('/api/sales', verifyToken, salesRoutes);
app.use('/api/purchase', verifyToken, purchaseRoutes);
app.use('/api/customer', verifyToken, customerRoutes);
app.use('/api/supplier', verifyToken, supplierRoutes);
app.use('/api/expense', verifyToken, expenseRoutes);
app.use('/api/inventory', verifyToken, inventoryRoutes);
app.use('/api/report', verifyToken, reportRoutes);
app.use('/api/backup', verifyToken, backupRoutes);
app.use('/api/business', businessRoutes);
app.use('/api/godown', verifyToken, godownRoutes);
app.use('/api/notifications', verifyToken, notificationsRoutes);
app.use('/api/activity-log', verifyToken, activityLogRoutes);

// Serve static files from React build
app.use(express.static(path.join(__dirname, 'client/build')));

// Catch-all handler for SPA
app.get('*', (req, res) => {
  res.sendFile(path.join(__dirname, 'client/build', 'index.html'));
});

process.on('SIGINT', () => {
  db.close().then(() => {
    console.log('Database closed');
    process.exit(0);
  });
});

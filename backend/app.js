import express from 'express';
import mongoose from 'mongoose';
import vehicleRoutes from './routes/vehicleRoutes.js';
import driverRoutes from './routes/driverRoutes.js';
import maintenanceRoutes from './routes/maintenanceRoutes.js';
import dashboardRoutes from './routes/dashboardRoutes.js';
import authRoutes from './routes/authRoutes.js';
import { requireAuth } from './middleware/requireAuth.js';
import { securityHeaders, corsAllowList, apiLimiter, loginLimiter } from './middleware/security.js';
import aiRoutes from './routes/aiRoutes.js';

const app = express();

app.use(securityHeaders());
app.use(corsAllowList());

// Limits are off in tests so the login tests cannot trip them
if (process.env.NODE_ENV !== 'test') {
  app.use('/api', apiLimiter());
  app.use('/api/auth/login', loginLimiter());
}

app.use(express.json());

app.use('/api/auth', authRoutes);
app.use('/api/vehicles', requireAuth, vehicleRoutes);
app.use('/api/drivers', requireAuth, driverRoutes);
app.use('/api/maintenance', requireAuth, maintenanceRoutes);
app.use('/api/dashboard', requireAuth, dashboardRoutes);
app.use('/api/ai', requireAuth, aiRoutes);

app.get('/api/health', (req, res) => {
  const states = ['disconnected', 'connected', 'connecting', 'disconnecting'];
  res.json({
    status: 'ok',
    database: states[mongoose.connection.readyState] ?? 'unknown',
  });
});

// 404 handler: runs only if no route above matched
app.use((req, res) => {
  res.status(404).json({ error: 'Not found' });
});

// Central error handler: Express recognises it by its 4 arguments
app.use((err, req, res, _next) => {
  console.error(err);
  res.status(500).json({ error: 'Internal server error' });
});

export default app;
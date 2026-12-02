import express from 'express';
import mongoose from 'mongoose';
import vehicleRoutes from './routes/vehicleRoutes.js';
import driverRoutes from './routes/driverRoutes.js';
import maintenanceRoutes from './routes/maintenanceRoutes.js';
import dashboardRoutes from './routes/dashboardRoutes.js';
import authRoutes from './routes/authRoutes.js';
import { requireAuth } from './middleware/requireAuth.js';

const app = express();

app.use(express.json());

app.use('/api/auth', authRoutes);
app.use('/api/vehicles', requireAuth, vehicleRoutes);
app.use('/api/drivers', requireAuth, driverRoutes);
app.use('/api/maintenance', requireAuth, maintenanceRoutes);
app.use('/api/dashboard', requireAuth, dashboardRoutes);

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
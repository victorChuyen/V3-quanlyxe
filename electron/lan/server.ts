import express from 'express';
import cors from 'cors';
import bodyParser from 'body-parser';
import {
    vehicleHandlers,
    driverHandlers,
    tripHandlers,
    routeHandlers,
    customerHandlers,
    tripExpenseHandlers,
    expenseHandlers,
    maintenanceHandlers,
    expenseCategoryHandlers,
    companySettingsHandlers,
    authHandlers
} from '../services';

let server: any = null;

export const startServer = (port: number, token: string) => {
    if (server) {
        console.log('[LAN Server] Already running');
        return;
    }

    const app = express();

    // Middleware
    app.use(cors());
    app.use(bodyParser.json());

    // Logging
    app.use((req, res, next) => {
        console.log(`[LAN API] ${req.method} ${req.url}`);
        next();
    });

    // Auth Middleware
    app.use((req, res, next) => {
        // Skip auth for health check
        if (req.path === '/health') return next();

        const clientToken = req.headers['x-lan-token'];
        if (!clientToken || clientToken !== token) {
            console.warn(`[LAN Auth] Invalid token: ${clientToken}`);
            return res.status(401).json({ error: 'Unauthorized: Invalid LAN Token' });
        }
        next();
    });

    // Health Check
    app.get('/health', (req, res) => {
        res.json({ status: 'ok', version: '1.0.0', mode: 'LAN_SERVER' });
    });

    // ==========================================
    // API Routes (Mapped to Offline Handlers)
    // ==========================================

    // --- Vehicles ---
    app.get('/api/vehicles', (req, res) => {
        const limit = Number(req.query.limit) || 100;
        const offset = Number(req.query.offset) || 0;
        if (req.query.status) {
            res.json(vehicleHandlers.listByStatus(String(req.query.status), limit));
        } else if (req.query.search) {
            res.json(vehicleHandlers.search(String(req.query.search), limit));
        } else {
            res.json(vehicleHandlers.list(limit, offset));
        }
    });

    app.get('/api/vehicles/:id', (req, res) => {
        res.json(vehicleHandlers.getById(req.params.id));
    });

    app.post('/api/vehicles', (req, res) => {
        res.json(vehicleHandlers.create(req.body));
    });

    app.put('/api/vehicles/:id', (req, res) => {
        res.json(vehicleHandlers.update(req.params.id, req.body));
    });

    app.delete('/api/vehicles/:id', (req, res) => {
        vehicleHandlers.delete(req.params.id);
        res.json({ success: true });
    });

    // --- Drivers ---
    app.get('/api/drivers', (req, res) => {
        const limit = Number(req.query.limit) || 100;
        const offset = Number(req.query.offset) || 0;
        if (req.query.status) {
            res.json(driverHandlers.listByStatus(String(req.query.status)));
        } else if (req.query.search) {
            res.json(driverHandlers.search(String(req.query.search)));
        } else {
            res.json(driverHandlers.list(limit, offset));
        }
    });

    app.get('/api/drivers/:id', (req, res) => {
        res.json(driverHandlers.getById(req.params.id));
    });

    app.post('/api/drivers', (req, res) => {
        res.json(driverHandlers.create(req.body));
    });

    app.put('/api/drivers/:id', (req, res) => {
        res.json(driverHandlers.update(req.params.id, req.body));
    });

    app.delete('/api/drivers/:id', (req, res) => {
        driverHandlers.delete(req.params.id);
        res.json({ success: true });
    });

    // --- Trips ---
    app.get('/api/trips', (req, res) => {
        const limit = Number(req.query.limit) || 50;
        const offset = Number(req.query.offset) || 0;

        if (req.query.driverId) {
            res.json(tripHandlers.listByDriver(String(req.query.driverId), limit));
        } else if (req.query.vehicleId) {
            res.json(tripHandlers.listByVehicle(String(req.query.vehicleId), limit));
        } else if (req.query.startDate && req.query.endDate) {
            res.json(tripHandlers.listByDateRange(String(req.query.startDate), String(req.query.endDate)));
        } else if (req.query.status) {
            res.json(tripHandlers.listByStatus(String(req.query.status), limit));
        } else {
            res.json(tripHandlers.list(limit, offset));
        }
    });

    app.get('/api/trips/:id', (req, res) => {
        res.json(tripHandlers.getById(req.params.id));
    });

    app.post('/api/trips', (req, res) => {
        res.json(tripHandlers.create(req.body));
    });

    app.put('/api/trips/:id', (req, res) => {
        res.json(tripHandlers.update(req.params.id, req.body));
    });

    app.delete('/api/trips/:id', (req, res) => {
        tripHandlers.delete(req.params.id);
        res.json({ success: true });
    });

    // --- Customers ---
    app.get('/api/customers', (req, res) => {
        const limit = Number(req.query.limit) || 50;
        const offset = Number(req.query.offset) || 0;
        if (req.query.search) {
            res.json(customerHandlers.search(String(req.query.search), limit));
        } else {
            res.json(customerHandlers.list(limit, offset));
        }
    });

    app.post('/api/customers', (req, res) => {
        res.json(customerHandlers.create(req.body));
    });

    app.put('/api/customers/:id', (req, res) => {
        res.json(customerHandlers.update(req.params.id, req.body));
    });

    app.delete('/api/customers/:id', (req, res) => {
        customerHandlers.delete(req.params.id);
        res.json({ success: true });
    });

    // --- Routes ---
    app.get('/api/routes', (req, res) => {
        const limit = Number(req.query.limit) || 50;
        const offset = Number(req.query.offset) || 0;
        res.json(routeHandlers.list(limit, offset));
    });

    app.post('/api/routes', (req, res) => {
        res.json(routeHandlers.create(req.body));
    });

    app.put('/api/routes/:id', (req, res) => {
        res.json(routeHandlers.update(req.params.id, req.body));
    });

    // --- Expenses ---
    app.get('/api/expenses', (req, res) => {
        const limit = Number(req.query.limit) || 100;
        const offset = Number(req.query.offset) || 0;
        if (req.query.tripId) {
            res.json(expenseHandlers.listByTrip(String(req.query.tripId)));
        } else {
            res.json(expenseHandlers.list(limit, offset));
        }
    });

    app.post('/api/expenses', (req, res) => {
        res.json(expenseHandlers.create(req.body));
    });

    app.put('/api/expenses/:id', (req, res) => {
        res.json(expenseHandlers.update(req.params.id, req.body));
    });

    app.delete('/api/expenses/:id', (req, res) => {
        expenseHandlers.delete(req.params.id);
        res.json({ success: true });
    });

    // Keep alive / Start
    server = app.listen(port, '0.0.0.0', () => {
        console.log(`[LAN Server] Running on port ${port} with token check enabled.`);
    });
};

export const stopServer = () => {
    if (server) {
        server.close(() => {
            console.log('[LAN Server] Stopped.');
            server = null;
        });
    }
};

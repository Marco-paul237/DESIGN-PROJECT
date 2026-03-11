import express from 'express';
import { createServer } from 'http';
import { Server, Socket } from 'socket.io';
import cors from 'cors';
import dotenv from 'dotenv';
import { AccessEvent } from '../../shared/types.js'; // Note the .js extension for ESM if needed, or rely on TS
import fileRoutes from './routes/file.routes.js';
import authRoutes from './routes/auth.routes.js';

dotenv.config();

const app = express();
const httpServer = createServer(app);
const io = new Server(httpServer, {
  cors: {
    origin: '*',
    methods: ['GET', 'POST'],
  },
});

app.use(cors());
app.use(express.json());

// Routes
app.use('/api/files', fileRoutes);
app.use('/api/auth', authRoutes);

// Simulated database for access events
const accessEvents: AccessEvent[] = [];

io.on('connection', (socket: Socket) => {
  console.log('Client connected:', socket.id);

  socket.on('disconnect', () => {
    console.log('Client disconnected:', socket.id);
  });
});

app.get('/api/health', (req, res) => {
  res.json({ status: 'ok', timestamp: new Date().toISOString() });
});

// Endpoint to simulate an access event (for internal use/demo)
app.post('/api/events/simulate', (req, res) => {
  const event: AccessEvent = {
    id: Math.random().toString(36).substr(2, 9),
    timestamp: new Date().toISOString(),
    ...req.body,
  };
  accessEvents.push(event);
  io.emit('new-access-event', event);
  res.status(201).json(event);
});

export { io }; // Export io for use in other routes if needed

// Simulate Real-time events for the demo
const users = ['Alice Freeman', 'Robert Chen', 'Sarah Miller', 'David Wilson'];
const files = ['Patent_V1.pdf', 'Core_Algorithm.rs', 'Design_Specs.dwg', 'Confidential_Budget.xlsx'];

setInterval(async () => {
  const user = users[Math.floor(Math.random() * users.length)];
  const file = files[Math.floor(Math.random() * files.length)];
  
  const event: AccessEvent = {
    id: Math.random().toString(36).substr(2, 9),
    timestamp: new Date().toISOString(),
    userId: 'user-' + Math.floor(Math.random() * 100),
    userName: user || 'Unknown',
    fileId: 'file-' + Math.floor(Math.random() * 100),
    fileName: file || 'Unknown',
    action: 'view',
    location: { city: 'London', country: 'UK' },
    riskScore: Math.floor(Math.random() * 40), // Usually low risk
    anomalyDetected: false
  };

  // Occasionally simulate high risk
  if (Math.random() > 0.9) {
    event.riskScore = 85;
    event.anomalyDetected = true;
    event.userName = 'Unauthorized_User_88';
  }

  accessEvents.push(event);
  io.emit('new-access-event', event);
  console.log(`Simulated Event: ${event.userName} accessed ${event.fileName}`);
}, 5000);

const PORT = process.env.PORT || 3001;
httpServer.listen(PORT, () => {
  console.log(`SecurStor Security Engine running on port ${PORT}`);
});

import express from 'express';
import cors from 'cors';
import dotenv from 'dotenv';
import path from 'path';
import fs from 'fs';
import connectDB from './config/db';

// Import Routes
import authRoutes from './routes/authRoutes';
import chatRoutes from './routes/chatRoutes';
import voiceRoutes from './routes/voiceRoutes';
import sttRoutes from './routes/sttRoutes';
import ttsRoutes from './routes/ttsRoutes';
import settingsRoutes from './routes/settingsRoutes';
import historyRoutes from './routes/historyRoutes';

dotenv.config();

const app = express();
const PORT = process.env.PORT || 5000;

// Connect Database
connectDB();

// Middlewares
app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Ensure upload directories exist
const uploadsDir = path.join(__dirname, '../uploads');
if (!fs.existsSync(uploadsDir)) {
  fs.mkdirSync(uploadsDir, { recursive: true });
}

// Serve static uploads
app.use('/uploads', express.static(uploadsDir));

// Route Bindings
app.use('/auth', authRoutes);
app.use('/chat', chatRoutes);
app.use('/voice', voiceRoutes);
app.use('/stt', sttRoutes);
app.use('/tts', ttsRoutes);
app.use('/settings', settingsRoutes);
app.use('/history', historyRoutes);

// Base route
app.get('/', (req, res) => {
  res.json({ message: 'AI Voice Assistant Server is running' });
});

// Error handling middleware
app.use((err: any, req: express.Request, res: express.Response, next: express.NextFunction) => {
  console.error(err.stack);
  res.status(500).json({ message: 'Internal Server Error', error: err.message });
});

// Start Server
app.listen(PORT, () => {
  console.log(`Server running on port ${PORT}`);
});

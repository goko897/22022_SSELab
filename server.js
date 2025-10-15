import express from 'express';
import mongoose from 'mongoose';
import bcrypt from 'bcrypt';
import jwt from 'jsonwebtoken';
import bodyParser from 'body-parser';
import Joi from 'joi';
import cors from 'cors';
import User from './models/user.js';
import Device from './models/device.js';
import { auth } from './middlewares/auth.js';

const app = express();
app.use(cors());
app.use(bodyParser.json());
app.use(express.static('public'));

const SECRET = process.env.JWT_SECRET || 'dev-secret-change-me';
const MONGO_URI = process.env.MONGO_URI || 'mongodb://localhost:27017/iot-monitor';

// Connect MongoDB
mongoose.connect(MONGO_URI)
  .then(() => console.log('✅ MongoDB connected'))
  .catch(err => console.error('MongoDB connection error:', err));

// ===== AUTH ROUTES =====

// Register
app.post('/register', async (req, res) => {
  const schema = Joi.object({
    email: Joi.string().email().required(),
    password: Joi.string().min(6).required()
  });

  const { error } = schema.validate(req.body);
  if (error) return res.status(400).json({ error: error.details[0].message });

  const { email, password } = req.body;
  try {
    const existing = await User.findOne({ email });
    if (existing) return res.status(400).json({ error: 'User already exists' });
    const hash = await bcrypt.hash(password, 12);
    await User.create({ email, passwordHash: hash });
    res.status(201).json({ message: 'User registered successfully' });
  } catch (e) {
    res.status(500).json({ error: 'Server error' });
  }
});

// Login
app.post('/login', async (req, res) => {
  const { email, password } = req.body;
  const user = await User.findOne({ email });
  if (!user) return res.status(401).json({ error: 'Invalid credentials' });

  const valid = await bcrypt.compare(password, user.passwordHash);
  if (!valid) return res.status(401).json({ error: 'Invalid credentials' });

  const token = jwt.sign({ sub: user._id, email: user.email }, SECRET, { expiresIn: '1h' });
  res.json({ token });
});

// ===== DEVICE ROUTES =====

// Add device
app.post('/devices', auth, async (req, res) => {
  const schema = Joi.object({
    deviceName: Joi.string().min(3).max(50).required(),
    status: Joi.string().valid('online', 'offline'),
    temperature: Joi.number().min(-50).max(150)
  });

  const { error } = schema.validate(req.body);
  if (error) return res.status(400).json({ error: error.details[0].message });

  const device = await Device.create({ ...req.body, userId: req.user.sub });
  res.status(201).json(device);
});

// List user devices
app.get('/devices', auth, async (req, res) => {
  const devices = await Device.find({ userId: req.user.sub });
  res.json(devices);
});

// Update device status
app.patch('/devices/:id/status', auth, async (req, res) => {
  const schema = Joi.object({
    status: Joi.string().valid('online', 'offline'),
    temperature: Joi.number().min(-50).max(150)
  });

  const { error } = schema.validate(req.body);
  if (error) return res.status(400).json({ error: error.details[0].message });

  const device = await Device.findOneAndUpdate(
    { _id: req.params.id, userId: req.user.sub },
    { ...req.body, lastUpdated: Date.now() },
    { new: true }
  );

  if (!device) return res.status(404).json({ error: 'Device not found' });
  res.json(device);
});

// Delete device
app.delete('/devices/:id', auth, async (req, res) => {
  const result = await Device.findOneAndDelete({ _id: req.params.id, userId: req.user.sub });
  if (!result) return res.status(404).json({ error: 'Device not found' });
  res.json({ message: 'Device deleted' });
});

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => console.log(`🚀 IoT Monitor API running on port ${PORT}`));

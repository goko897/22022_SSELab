import mongoose from 'mongoose';

const deviceSchema = new mongoose.Schema({
  userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  deviceName: { type: String, required: true },
  status: { type: String, enum: ['online', 'offline'], default: 'offline' },
  temperature: { type: Number, min: -50, max: 150, default: 0 },
  lastUpdated: { type: Date, default: Date.now }
});

export default mongoose.model('Device', deviceSchema);

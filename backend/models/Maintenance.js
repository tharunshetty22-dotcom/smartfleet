import mongoose from 'mongoose';

const maintenanceSchema = new mongoose.Schema(
  {
    vehicle: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Vehicle',
      required: true,
      index: true,
    },
    serviceType: { type: String, required: true, trim: true },
    dueDate: { type: Date },
    dueOdometerKm: { type: Number, min: 0 },
    completedAt: { type: Date },
    cost: { type: Number, min: 0 },
    notes: { type: String, trim: true, maxlength: 500 },
  },
  { timestamps: true },
);

export default mongoose.model('Maintenance', maintenanceSchema);
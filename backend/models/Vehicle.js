import mongoose from 'mongoose';

const vehicleSchema = new mongoose.Schema(
  {
    registrationNumber: {
      type: String,
      required: true,
      unique: true,
      trim: true,
      uppercase: true,
    },
    type: {
      type: String,
      required: true,
      trim: true,
    },
    status: {
      type: String,
      enum: ['active', 'inactive', 'maintenance'],
      default: 'active',
    },
    odometerKm: {
      type: Number,
      required: true,
      min: 0,
      default: 0,
    },
    insuranceExpiry: { type: Date },
    emissionsExpiry: { type: Date },
    driver: { type: mongoose.Schema.Types.ObjectId, ref: 'Driver' },
  },
  { timestamps: true }
);

// One driver per vehicle. Vehicles without a driver are not checked.
vehicleSchema.index(
  { driver: 1 },
  { unique: true, partialFilterExpression: { driver: { $type: 'objectId' } } }
);

const Vehicle = mongoose.model('Vehicle', vehicleSchema);

export default Vehicle;
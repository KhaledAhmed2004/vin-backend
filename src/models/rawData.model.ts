import mongoose from 'mongoose';

const rawDataSchema = new mongoose.Schema({

  vin: { type: String },
  type: { type: String },
  data: { type: mongoose.Schema.Types.Mixed },
}, { timestamps: true });

const RawData = mongoose.model('RawData', rawDataSchema);

export default RawData;
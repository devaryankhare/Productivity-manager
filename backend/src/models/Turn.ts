import { model, Schema } from 'mongoose';

export default model('Turn', new Schema({
  userId: { type: Schema.Types.ObjectId, required: true, index: true },
  action: Schema.Types.Mixed,
  status: { type: String, enum: ['pending', 'applying', 'applied', 'cancelled', 'expired'] },
  question: { type: String, required: true },
  reply: { type: String, required: true },
}, { timestamps: true }));

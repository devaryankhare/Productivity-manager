import { model, Schema } from 'mongoose';

export default model('Turn', new Schema({
  userId: { type: Schema.Types.ObjectId, required: true, index: true },
  question: { type: String, required: true },
  reply: { type: String, required: true },
}, { timestamps: true }));

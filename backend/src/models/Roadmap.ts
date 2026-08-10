import mongoose, { Schema, model, models } from 'mongoose';

const TaskSchema = new Schema({
  id: { type: String, required: true },
  title: { type: String, required: true },
  completed: { type: Boolean, default: false },
});

const MilestoneSchema = new Schema({
  id: { type: String, required: true },
  title: { type: String, required: true },
  status: {
    type: String,
    enum: ['in_progress', 'pending', 'completed'],
    default: 'pending',
  },
  tasks: [TaskSchema],
});

const RoadmapSchema = new Schema(
  {
    userId: { type: Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    title: { type: String, required: true },
    timeframe: { type: String, required: true },
    dailyCommitment: { type: String, default: 'Flexible' },
    summary: { type: String, required: true },
    milestones: [MilestoneSchema],
  },
  { timestamps: true }
);

const Roadmap = models.Roadmap || model('Roadmap', RoadmapSchema);

export default Roadmap;

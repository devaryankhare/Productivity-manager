import { Schema, model } from 'mongoose';

const TaskSchema = new Schema({
  id: { type: String, required: true },
  title: { type: String, required: true },
  dueDate: String,
  completedAt: Date,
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
    startDate: String,
    goal: String,
    timeframe: { type: String, required: true },
    dailyCommitment: { type: String, default: 'Flexible' },
    summary: { type: String, required: true },
    milestones: [MilestoneSchema],
  },
  { timestamps: true, optimisticConcurrency: true }
);

const Roadmap = model('Roadmap', RoadmapSchema);

export default Roadmap;

import mongoose, { Document, Schema } from 'mongoose';

export interface IExam extends Document {
  title: string;
  code: string;
  subjectId: mongoose.Types.ObjectId;
  questions: mongoose.Types.ObjectId[];
  duration: number; // Tính bằng phút
  startTime: Date;
  endTime: Date;
  maxAttempts: number;
  createdBy: mongoose.Types.ObjectId;
  isPublished: boolean;
}

const examSchema = new Schema<IExam>(
  {
    title: { type: String, required: true, trim: true },
    code: { type: String, required: true, unique: true, uppercase: true, trim: true },
    subjectId: { type: Schema.Types.ObjectId, ref: 'Subject', required: true },
    questions: [{ type: Schema.Types.ObjectId, ref: 'Question' }],
    duration: { type: Number, required: true, min: 1 },
    startTime: { type: Date, required: true },
    endTime: { type: Date, required: true },
    maxAttempts: { type: Number, required: true, min: 1, default: 1 },
    createdBy: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    isPublished: { type: Boolean, default: true },
  },
  { timestamps: true }
);

export const Exam = mongoose.model<IExam>('Exam', examSchema);
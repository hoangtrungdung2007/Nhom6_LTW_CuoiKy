import mongoose, { Document, Schema } from 'mongoose';

export interface ISubmissionAnswer {
  questionId: mongoose.Types.ObjectId;
  selectedOptionIds: string[];
  isCorrect: boolean;
}

export interface ISubmission extends Document {
  examId: mongoose.Types.ObjectId;
  studentId: mongoose.Types.ObjectId;
  answers: ISubmissionAnswer[];
  score: number;
  totalCorrect: number;
  totalQuestions: number;
  startedAt: Date;
  submittedAt?: Date;
  durationSeconds: number;
  tabSwitchCount: number;
  status: 'in_progress' | 'submitted';
}

const submissionAnswerSchema = new Schema<ISubmissionAnswer>(
  {
    questionId: { type: Schema.Types.ObjectId, ref: 'Question', required: true },
    selectedOptionIds: [{ type: String }],
    isCorrect: { type: Boolean, default: false },
  },
  { _id: false }
);

const submissionSchema = new Schema<ISubmission>(
  {
    examId: { type: Schema.Types.ObjectId, ref: 'Exam', required: true, index: true },
    studentId: { type: Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    answers: [submissionAnswerSchema],
    score: { type: Number, default: 0, min: 0, max: 10 },
    totalCorrect: { type: Number, default: 0 },
    totalQuestions: { type: Number, default: 0 },
    startedAt: { type: Date, required: true },
    submittedAt: { type: Date },
    durationSeconds: { type: Number, default: 0 },
    tabSwitchCount: { type: Number, default: 0 },
    status: {
      type: String,
      enum: ['in_progress', 'submitted'],
      default: 'in_progress',
      index: true,
    },
  },
  { timestamps: true }
);

// Đăng ký Schema dự phòng nếu model Exam / Question chưa được merge vào nhánh hiện tại
if (!mongoose.models.Question) {
  mongoose.model(
    'Question',
    new Schema({
      content: String,
      type: { type: String, enum: ['single', 'multiple'], default: 'single' },
      options: [{ _id: String, text: String, isCorrect: Boolean }],
      explanation: String,
    })
  );
}

if (!mongoose.models.Exam) {
  mongoose.model(
    'Exam',
    new Schema({
      code: String,
      title: String,
      subjectId: { type: Schema.Types.ObjectId, ref: 'Subject' },
      duration: Number,
    })
  );
}

export const Submission =
  (mongoose.models.Submission as mongoose.Model<ISubmission>) ||
  mongoose.model<ISubmission>('Submission', submissionSchema);
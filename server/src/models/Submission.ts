import mongoose, { Document, Schema } from 'mongoose';

export interface IAnswerRecord {
  questionId: mongoose.Types.ObjectId;
  selectedOptions: string[]; // Lưu danh sách _id của option đã chọn
}

export interface IShuffledQuestionMeta {
  questionId: mongoose.Types.ObjectId;
  optionOrder: string[]; // Thứ tự _id các đáp án đã trộn cho lần thi này
}

export interface ISubmission extends Document {
  examId: mongoose.Types.ObjectId;
  studentId: mongoose.Types.ObjectId;
  startedAt: Date;
  expiresAt: Date;
  submittedAt?: Date;
  questionLayout: IShuffledQuestionMeta[];
  answers: IAnswerRecord[];
  score: number;
  correctCount: number;
  totalQuestions: number;
  tabSwitchCount: number;
  status: 'in_progress' | 'submitted';
}

const submissionSchema = new Schema<ISubmission>(
  {
    examId: { type: Schema.Types.ObjectId, ref: 'Exam', required: true },
    studentId: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    startedAt: { type: Date, required: true, default: Date.now },
    expiresAt: { type: Date, required: true },
    submittedAt: { type: Date },
    questionLayout: [
      {
        questionId: { type: Schema.Types.ObjectId, ref: 'Question', required: true },
        optionOrder: [{ type: String }],
      },
    ],
    answers: [
      {
        questionId: { type: Schema.Types.ObjectId, ref: 'Question', required: true },
        selectedOptions: [{ type: String }],
      },
    ],
    score: { type: Number, default: 0 },
    correctCount: { type: Number, default: 0 },
    totalQuestions: { type: Number, required: true },
    tabSwitchCount: { type: Number, default: 0 },
    status: {
      type: String,
      enum: ['in_progress', 'submitted'],
      default: 'in_progress',
    },
  },
  { timestamps: true }
);

submissionSchema.index({ examId: 1, studentId: 1 });

export const Submission = mongoose.model<ISubmission>('Submission', submissionSchema);
import mongoose, { Document, Schema } from 'mongoose';

export interface IExam extends Document {
  title: string;
  examCode: string;
  description?: string;
  subjectId: mongoose.Types.ObjectId;
  createdBy: mongoose.Types.ObjectId;
  questionIds: mongoose.Types.ObjectId[];
  duration: number; // phút
  openTime: Date;
  closeTime: Date;
  maxAttempts: number;
  isPublished: boolean;
  createdAt: Date;
  updatedAt: Date;
}

const examSchema = new Schema<IExam>(
  {
    title: { type: String, required: [true, 'Tên đề thi là bắt buộc'], trim: true },
    examCode: {
      type: String,
      required: [true, 'Mã đề thi là bắt buộc'],
      unique: true,
      uppercase: true,
      trim: true,
    },
    description: { type: String, trim: true },
    subjectId: { type: Schema.Types.ObjectId, ref: 'Subject', required: [true, 'Môn học là bắt buộc'] },
    createdBy: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    questionIds: [{ type: Schema.Types.ObjectId, ref: 'Question' }],
    duration: { type: Number, required: true, min: [1, 'Thời gian làm bài tối thiểu 1 phút'] },
    openTime: { type: Date, required: [true, 'Thời gian mở đề là bắt buộc'] },
    closeTime: { type: Date, required: [true, 'Thời gian đóng đề là bắt buộc'] },
    maxAttempts: { type: Number, default: 1, min: [1, 'Số lần thi tối thiểu là 1'] },
    isPublished: { type: Boolean, default: true },
  },
  { timestamps: true }
);

examSchema.pre('validate', function () {
  if (this.openTime && this.closeTime && this.closeTime <= this.openTime) {
    throw new Error('Thời gian đóng đề phải sau thời gian mở đề');
  }
});

export const Exam = mongoose.model<IExam>('Exam', examSchema);
import mongoose, { Document, Schema } from 'mongoose';

export type QuestionType = 'single' | 'multiple';
export type DifficultyLevel = 'easy' | 'medium' | 'hard';

export interface IOption {
  _id?: mongoose.Types.ObjectId;
  text: string;
  isCorrect: boolean;
}

export interface IQuestion extends Document {
  content: string;
  type: QuestionType;
  difficulty: DifficultyLevel;
  options: IOption[];
  explanation?: string;
  subjectId: mongoose.Types.ObjectId;
  createdBy: mongoose.Types.ObjectId;
  createdAt: Date;
  updatedAt: Date;
}

const optionSchema = new Schema<IOption>({
  text: { type: String, required: [true, 'Nội dung đáp án không được để trống'], trim: true },
  isCorrect: { type: Boolean, default: false },
});

const questionSchema = new Schema<IQuestion>(
  {
    content: { type: String, required: [true, 'Nội dung câu hỏi là bắt buộc'], trim: true },
    type: {
      type: String,
      enum: ['single', 'multiple'],
      default: 'single',
    },
    difficulty: {
      type: String,
      enum: ['easy', 'medium', 'hard'],
      required: [true, 'Độ khó là bắt buộc'],
    },
    options: {
      type: [optionSchema],
      validate: [
        {
          validator: (val: IOption[]) => Array.isArray(val) && val.length >= 2,
          message: 'Câu hỏi phải có ít nhất 2 đáp án',
        },
        {
          validator: (val: IOption[]) => val.some((opt) => opt.isCorrect),
          message: 'Phải có ít nhất 1 đáp án đúng',
        },
      ],
    },
    explanation: { type: String, trim: true },
    subjectId: { type: Schema.Types.ObjectId, ref: 'Subject', required: [true, 'Môn học là bắt buộc'] },
    createdBy: { type: Schema.Types.ObjectId, ref: 'User', required: true },
  },
  { timestamps: true }
);

export const Question = mongoose.model<IQuestion>('Question', questionSchema);
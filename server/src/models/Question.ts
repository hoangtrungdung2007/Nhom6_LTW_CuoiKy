import mongoose, { Document, Schema } from 'mongoose';

export interface IQuestionOption {
  _id: mongoose.Types.ObjectId;
  text: string;
  isCorrect: boolean;
}

export interface IQuestion extends Document {
  subjectId: mongoose.Types.ObjectId;
  content: string;
  type: 'single' | 'multiple';
  difficulty: 'easy' | 'medium' | 'hard';
  options: IQuestionOption[];
  explanation?: string;
  createdBy: mongoose.Types.ObjectId;
}

const optionSchema = new Schema<IQuestionOption>({
  text: { type: String, required: true, trim: true },
  isCorrect: { type: Boolean, required: true, default: false },
});

const questionSchema = new Schema<IQuestion>(
  {
    subjectId: { type: Schema.Types.ObjectId, ref: 'Subject', required: true },
    content: { type: String, required: true, trim: true },
    type: { type: String, enum: ['single', 'multiple'], default: 'single' },
    difficulty: { type: String, enum: ['easy', 'medium', 'hard'], default: 'medium' },
    options: {
      type: [optionSchema],
      validate: [(val: IQuestionOption[]) => val.length >= 2, 'Câu hỏi cần ít nhất 2 đáp án'],
    },
    explanation: { type: String, trim: true },
    createdBy: { type: Schema.Types.ObjectId, ref: 'User', required: true },
  },
  { timestamps: true }
);

export const Question = mongoose.model<IQuestion>('Question', questionSchema);
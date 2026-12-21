import mongoose, { Document, Schema } from 'mongoose';

export interface ISubject extends Document {
  code: string;
  name: string;
  credits: number;
  description?: string;
  isActive: boolean;
}

const subjectSchema = new Schema<ISubject>(
  {
    code: {
      type: String,
      required: [true, 'Mã môn học là bắt buộc'],
      unique: true,
      uppercase: true,
      trim: true,
    },
    name: { type: String, required: [true, 'Tên môn học là bắt buộc'], trim: true },
    credits: { type: Number, required: true, min: 1, max: 10, default: 3 },
    description: { type: String, trim: true },
    isActive: { type: Boolean, default: true },
  },
  { timestamps: true }
);

export const Subject = mongoose.model<ISubject>('Subject', subjectSchema);

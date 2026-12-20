import mongoose, { Document, Schema } from 'mongoose';
import bcrypt from 'bcryptjs';

export type UserRole = 'student' | 'lecturer' | 'admin';

export interface IUser extends Document {
  fullName: string;
  email: string;
  password: string;
  role: UserRole;
  studentCode?: string;
  isActive: boolean;
  comparePassword(candidatePassword: string): Promise<boolean>;
}

const normalizeStudentCode = (value: unknown): unknown => {
  if (value === null || value === undefined) return undefined;
  if (typeof value === 'string') {
    const cleaned = value.trim().toUpperCase();
    return cleaned.length > 0 ? cleaned : undefined;
  }
  return value;
};

const userSchema = new Schema<IUser>(
  {
    fullName: { type: String, required: [true, 'Vui lòng nhập họ tên'], trim: true },
    email: {
      type: String,
      required: [true, 'Vui lòng nhập email'],
      unique: true,
      lowercase: true,
      trim: true,
    },
    password: { type: String, required: [true, 'Vui lòng nhập mật khẩu'], minlength: 6, select: false },
    role: {
      type: String,
      enum: ['student', 'lecturer', 'admin'],
      default: 'student',
    },
    studentCode: {
      type: String,
      trim: true,
      uppercase: true,
      unique: true,
      sparse: true,
      set: normalizeStudentCode,
    },
    isActive: { type: Boolean, default: true },
  },
  { timestamps: true }
);

userSchema.pre('save', async function () {
  if (!this.isModified('password')) return;
  const salt = await bcrypt.genSalt(10);
  this.password = await bcrypt.hash(this.password, salt);
});

userSchema.methods.comparePassword = async function (candidatePassword: string): Promise<boolean> {
  return bcrypt.compare(candidatePassword, this.password);
};

export const User = mongoose.model<IUser>('User', userSchema);
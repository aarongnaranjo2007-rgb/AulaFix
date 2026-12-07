import mongoose from 'mongoose';

export const USER_ROLES = Object.freeze(['STUDENT', 'TEACHER', 'MAINTENANCE', 'ADMIN']);
export const DEFAULT_USER_ROLE = 'STUDENT';

const userSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: true,
      trim: true,
    },
    email: {
      type: String,
      required: true,
      unique: true,
      lowercase: true,
      trim: true,
    },
    passwordHash: {
      type: String,
      required: true,
      select: false,
    },
    role: {
      type: String,
      enum: USER_ROLES,
      default: DEFAULT_USER_ROLE,
    },
    active: {
      type: Boolean,
      default: true,
    },
  },
  {
    timestamps: true,
  },
);

userSchema.set('toJSON', {
  transform: (_document, returnedObject) => {
    delete returnedObject.passwordHash;
    return returnedObject;
  },
});

const User = mongoose.model('User', userSchema);

export default User;

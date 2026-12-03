import mongoose, { Document, Schema } from 'mongoose';

export interface IUserAddress {
  _id?: mongoose.Types.ObjectId;
  label?: string;
  recipientName?: string;
  mobile?: string;
  house: string;
  street: string;
  landmark?: string;
  city: string;
  state: string;
  pincode: string;
  isDefault: boolean;
}

export interface IUser extends Document {
  name: string;
  email?: string;
  passwordHash?: string;
  mobile: string;
  isGuest: boolean;
  addresses: IUserAddress[];
  wishlist: mongoose.Types.ObjectId[];
  resetPasswordToken?: string;
  resetPasswordExpires?: Date;
  createdAt: Date;
  updatedAt: Date;
}

const userSchema = new Schema<IUser>({
  name: { type: String, required: true, trim: true },
  email: { type: String, lowercase: true, trim: true },
  passwordHash: { type: String, select: false },
  mobile: { type: String, required: true, trim: true },
  isGuest: { type: Boolean, default: true },
  addresses: [{
    label: { type: String, default: 'Home', trim: true },
    recipientName: { type: String, trim: true },
    mobile: { type: String, trim: true },
    house: { type: String, required: true, trim: true },
    street: { type: String, required: true, trim: true },
    landmark: { type: String, trim: true },
    city: { type: String, required: true, trim: true },
    state: { type: String, required: true, trim: true },
    pincode: { type: String, required: true, trim: true },
    isDefault: { type: Boolean, default: false }
  }],
  wishlist: [{ type: Schema.Types.ObjectId, ref: 'Product' }],
  resetPasswordToken: { type: String, select: false },
  resetPasswordExpires: { type: Date, select: false }
}, { timestamps: true });

userSchema.index({ mobile: 1 });
userSchema.index(
  { email: 1 },
  { unique: true, partialFilterExpression: { isGuest: false, email: { $type: 'string' } } }
);

export const User = mongoose.model<IUser>('User', userSchema);


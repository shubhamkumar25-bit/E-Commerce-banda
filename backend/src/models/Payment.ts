import mongoose, { Document, Schema } from 'mongoose';

export interface IPayment extends Document {
  order: mongoose.Types.ObjectId;
  orderId: string;
  user?: mongoose.Types.ObjectId;
  method: 'razorpay' | 'cod';
  status: 'pending' | 'paid' | 'failed' | 'refunded';
  amount: number;
  currency: string;
  razorpayOrderId?: string;
  razorpayPaymentId?: string;
  razorpaySignatureVerified: boolean;
  refundId?: string;
  refundAmount?: number;
  refundReason?: string;
  failureReason?: string;
  webhookEvents: {
    event: string;
    receivedAt: Date;
    payloadSummary?: string;
  }[];
  createdAt: Date;
  updatedAt: Date;
}

const paymentSchema = new Schema<IPayment>({
  order: { type: Schema.Types.ObjectId, ref: 'Order', required: true },
  orderId: { type: String, required: true, index: true },
  user: { type: Schema.Types.ObjectId, ref: 'User' },
  method: { type: String, enum: ['razorpay', 'cod'], required: true },
  status: {
    type: String,
    enum: ['pending', 'paid', 'failed', 'refunded'],
    default: 'pending'
  },
  amount: { type: Number, required: true, min: 0 },
  currency: { type: String, default: 'INR' },
  razorpayOrderId: { type: String, index: true },
  razorpayPaymentId: { type: String },
  razorpaySignatureVerified: { type: Boolean, default: false },
  refundId: String,
  refundAmount: Number,
  refundReason: String,
  failureReason: String,
  webhookEvents: [{
    event: { type: String, required: true },
    receivedAt: { type: Date, default: Date.now },
    payloadSummary: String
  }]
}, { timestamps: true });

paymentSchema.index({ order: 1 });
paymentSchema.index({ status: 1 });

export const Payment = mongoose.model<IPayment>('Payment', paymentSchema);


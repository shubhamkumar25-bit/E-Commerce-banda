import mongoose, { Document, Schema } from 'mongoose';

export type LeadershipProfileType = 'founder' | 'co-founder' | 'partner' | 'team-member';

export interface ILeadershipSocialLinks {
  linkedin?: string;
  instagram?: string;
  facebook?: string;
  website?: string;
}

export interface ILeadershipProfile extends Document {
  name: string;
  designation: string;
  profileType: LeadershipProfileType;
  biography: string;
  image: string;
  cloudinaryPublicId: string;
  socialLinks: ILeadershipSocialLinks;
  isFeatured: boolean;
  displayOrder: number;
  isActive: boolean;
  createdAt: Date;
  updatedAt: Date;
}

const leadershipProfileSchema = new Schema<ILeadershipProfile>({
  name: { type: String, required: true, trim: true, maxlength: 120 },
  designation: { type: String, required: true, trim: true, maxlength: 140 },
  profileType: {
    type: String,
    enum: ['founder', 'co-founder', 'partner', 'team-member'],
    required: true,
    default: 'team-member'
  },
  biography: { type: String, required: true, trim: true, maxlength: 1500 },
  image: { type: String, default: '', trim: true },
  cloudinaryPublicId: { type: String, default: '', trim: true },
  socialLinks: {
    linkedin: { type: String, default: '', trim: true },
    instagram: { type: String, default: '', trim: true },
    facebook: { type: String, default: '', trim: true },
    website: { type: String, default: '', trim: true }
  },
  isFeatured: { type: Boolean, default: false },
  displayOrder: { type: Number, default: 0, min: 0 },
  isActive: { type: Boolean, default: true }
}, { timestamps: true });

leadershipProfileSchema.index({ isActive: 1, displayOrder: 1, createdAt: 1 });
leadershipProfileSchema.index({ profileType: 1 });
leadershipProfileSchema.index({ cloudinaryPublicId: 1 });

export const LeadershipProfile = mongoose.model<ILeadershipProfile>('LeadershipProfile', leadershipProfileSchema);

import mongoose, { Document, Schema } from 'mongoose';

export interface IIngredient {
  name: string;
  description?: string;
  image?: string;
}

export interface IProductImageAsset {
  url: string;
  publicId?: string;
}

export interface IProduct extends Document {
  name: string;
  slug: string;
  shortDescription: string;
  description: string;
  category: mongoose.Types.ObjectId;
  image?: string;
  cloudinaryPublicId?: string;
  imageAssets?: IProductImageAsset[];
  images: string[];
  price: number;
  salePrice?: number;
  volume: string;
  ingredients: IIngredient[];
  howToUse: string;
  storage?: string;
  manufacturingInfo?: string;
  expiryInfo?: string;
  stock: number;
  sku?: string;
  isFeatured: boolean;
  isBestSeller: boolean;
  isActive: boolean;
  tags: string[];
  metaTitle?: string;
  metaDescription?: string;
  averageRating: number;
  totalReviews: number;
  totalSold: number;
  createdAt: Date;
  updatedAt: Date;
}

const productSchema = new Schema<IProduct>({
  name: { type: String, required: true, trim: true },
  slug: { type: String, required: true, unique: true, lowercase: true, trim: true },
  shortDescription: { type: String, required: true },
  description: { type: String, required: true },
  category: { type: Schema.Types.ObjectId, ref: 'Category', required: true },
  image: { type: String, default: '' },
  cloudinaryPublicId: { type: String, default: '' },
  imageAssets: [{
    url: { type: String, required: true },
    publicId: { type: String, default: '' }
  }],
  images: [{ type: String }],
  price: { type: Number, required: true, min: 0 },
  salePrice: { type: Number, min: 0 },
  volume: { type: String, default: '100 g' },
  ingredients: [{
    name: { type: String, required: true },
    description: { type: String, default: '' },
    image: { type: String, default: '' }
  }],
  howToUse: { type: String, default: '' },
  storage: { type: String, default: '' },
  manufacturingInfo: { type: String, default: '' },
  expiryInfo: { type: String, default: '' },
  stock: { type: Number, required: true, default: 50, min: 0 },
  sku: { type: String, default: '' },
  isFeatured: { type: Boolean, default: false },
  isBestSeller: { type: Boolean, default: false },
  isActive: { type: Boolean, default: true },
  tags: [{ type: String }],
  metaTitle: { type: String, default: '' },
  metaDescription: { type: String, default: '' },
  averageRating: { type: Number, default: 0 },
  totalReviews: { type: Number, default: 0 },
  totalSold: { type: Number, default: 0 }
}, { timestamps: true });

productSchema.index({ category: 1 });
productSchema.index({ isActive: 1 });
productSchema.index({ isFeatured: 1 });
productSchema.index({ isBestSeller: 1 });
productSchema.index({ cloudinaryPublicId: 1 });
productSchema.index({ name: 'text', description: 'text', shortDescription: 'text' });

export const Product = mongoose.model<IProduct>('Product', productSchema);

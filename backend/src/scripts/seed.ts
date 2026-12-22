import mongoose from 'mongoose';
import dotenv from 'dotenv';
import path from 'path';
import bcrypt from 'bcryptjs';
import { Category } from '../models/Category';
import { Product } from '../models/Product';
import { Admin } from '../models/Admin';
import { Coupon } from '../models/Coupon';
import { Blog } from '../models/Blog';
import { WebsiteSettings } from '../models/WebsiteSettings';

dotenv.config({ path: path.resolve(__dirname, '../../.env') });

const MONGODB_URI = process.env.MONGODB_URI;
const PRIMARY_PRODUCT_IMAGE = '/images/jeevanshaili.jpeg';
const SECONDARY_PRODUCT_IMAGE = '/images/jeevan-shaili-product.jpeg';
const PACKAGING_IMAGE = '/images/products/jeevan-shaili-dant-manjan.jpg';

async function seed() {
  if (!MONGODB_URI) throw new Error('MONGODB_URI is required to seed the database.');
  await mongoose.connect(MONGODB_URI, {
    serverSelectionTimeoutMS: 10000,
    maxPoolSize: 10
  });

  const adminEmail = (process.env.ADMIN_EMAIL || 'jeevanshailipvtltd@gmail.com').toLowerCase();
  const existingAdmin = await Admin.findOne({ email: adminEmail });
  if (!existingAdmin) {
    const adminPassword = process.env.ADMIN_PASSWORD?.trim();
    if (!adminPassword) {
      throw new Error('ADMIN_PASSWORD is required to create the initial admin account.');
    }
    await Admin.create({
      name: 'Jeevan Shaili Ayurveda Admin',
      email: adminEmail,
      password: await bcrypt.hash(adminPassword, 12),
      role: 'superadmin',
      isActive: true
    });
  }

  // Seed Categories (idempotent)
  const categoryDefinitions = [
    {
      name: 'Ayurvedic Oral Care',
      nameEnglish: 'Ayurvedic Oral Care',
      nameHindi: 'आयुर्वेदिक मुख देखभाल',
      slug: 'ayurvedic-oral-care',
      description: 'Traditional Ayurvedic-inspired herbal tooth powders and daily oral care.',
      descriptionEnglish: 'Traditional Ayurvedic-inspired herbal tooth powders and daily oral care.',
      descriptionHindi: 'पारंपरिक आयुर्वेदिक जड़ी-बूटियों से निर्मित दैनिक मुख देखभाल उत्पाद।',
      image: PRIMARY_PRODUCT_IMAGE,
      sortOrder: 1,
      isActive: true
    },
    {
      name: 'Family & Value Packs',
      nameEnglish: 'Family & Value Packs',
      nameHindi: 'परिवार एवं बचत पैक',
      slug: 'family-value-packs',
      description: 'Multi-pack jars and family-sized Ayurvedic Dant Manjan bundles.',
      descriptionEnglish: 'Multi-pack jars and family-sized Ayurvedic Dant Manjan bundles.',
      descriptionHindi: 'परिवार के लिए किफायती आयुर्वेदिक दंत मंजन कॉम्बो और बड़े पैक।',
      image: SECONDARY_PRODUCT_IMAGE,
      sortOrder: 2,
      isActive: true
    },
    {
      name: 'Travel & Starter Packs',
      nameEnglish: 'Travel & Starter Packs',
      nameHindi: 'यात्रा एवं स्टार्टर पैक',
      slug: 'travel-starter-packs',
      description: 'Compact jars for first-time users and travel convenience.',
      descriptionEnglish: 'Compact jars for first-time users and travel convenience.',
      descriptionHindi: 'यात्रा और पहली बार उपयोग के लिए सुविधाजनक छोटे पैक।',
      image: PACKAGING_IMAGE,
      sortOrder: 3,
      isActive: true
    }
  ];

  const categoriesBySlug = new Map<string, any>();
  for (const catDef of categoryDefinitions) {
    let cat = await Category.findOne({ slug: catDef.slug });
    if (!cat) {
      cat = await Category.create(catDef);
    }
    categoriesBySlug.set(catDef.slug, cat);
  }

  const oralCareCat = categoriesBySlug.get('ayurvedic-oral-care')!;
  const familyCat = categoriesBySlug.get('family-value-packs')!;
  const travelCat = categoriesBySlug.get('travel-starter-packs')!;

  const coreIngredients = [
    { name: 'Babool Bark (बबूल की छाल)', description: 'Traditional astringent botanical used in classical oral hygiene powders.' },
    { name: 'Neem (नीम)', description: 'Renowned Ayurvedic cleansing herb for fresh mouthfeel.' },
    { name: 'Mulethi / Licorice (मुलेठी)', description: 'Soothing botanical root valued for balanced herbal flavor.' },
    { name: 'Triphala - Amla, Baheda, Harad', description: 'Classical three-fruit Ayurvedic blend.' },
    { name: 'Laung / Clove (लौंग)', description: 'Aromatic spice traditionally prized in oral care.' },
    { name: 'Pudina & Bhimseni Camphor', description: 'Natural cooling botanicals for lasting freshness.' }
  ];

  // Seed Products (idempotent; preserves any admin-customized prices/stock if > 0)
  const productDefinitions = [
    {
      name: 'Jeevan Shaili Ayurvedic Dant Manjan',
      slug: 'jeevan-shaili-ayurvedic-dant-manjan',
      shortDescription: 'Signature 100 g herbal tooth powder formulated with 35+ natural Ayurvedic botanicals in Banda, UP.',
      description: 'Jeevan Shaili Ayurvedic Dant Manjan is our flagship herbal tooth powder rooted in traditional Indian Dinacharya practices from Banda, Uttar Pradesh.\n\nCrafted with classical botanicals including Babool bark, Neem, Mulethi, Triphala, Clove, Pudina, and Bhimseni Camphor, it offers gentle, refreshing daily oral care without harsh synthetic foaming agents. Refer to the product packaging for confirmed directions.',
      category: oralCareCat._id,
      images: [PRIMARY_PRODUCT_IMAGE, SECONDARY_PRODUCT_IMAGE, PACKAGING_IMAGE],
      price: 199,
      salePrice: 149,
      volume: '100 g',
      stock: 120,
      sku: 'JS-DM-100',
      isFeatured: true,
      isBestSeller: true,
      isActive: true,
      ingredients: coreIngredients,
      howToUse: 'Take a small quantity on a soft toothbrush or clean finger, gently massage gums and teeth, and rinse thoroughly with water. Follow the directions printed on the packaging.',
      storage: 'Store in a cool, dry place away from direct moisture. Keep lid tightly closed after every use.',
      manufacturingInfo: 'JEEVAN SHAILI PVT. LTD., Bangalipura, Banda, Uttar Pradesh - 210001, India',
      expiryInfo: 'Best before 24 months from the date of manufacturing (see jar label).',
      tags: ['ayurvedic', 'dant manjan', 'tooth powder', 'oral care', 'herbal', 'bestseller']
    },
    {
      name: 'Jeevan Shaili Ayurvedic Dant Manjan — Family Saver Pack',
      slug: 'jeevan-shaili-dant-manjan-family-pack',
      shortDescription: 'Value 200 g twin-jar pack of our 35+ herb Ayurvedic Dant Manjan for everyday family oral care.',
      description: 'Designed for households that follow traditional herbal oral care every morning and evening. Includes two sealed 100 g jars (200 g total) of Jeevan Shaili Ayurvedic Dant Manjan.',
      category: familyCat._id,
      images: [SECONDARY_PRODUCT_IMAGE, PRIMARY_PRODUCT_IMAGE],
      price: 398,
      salePrice: 279,
      volume: '200 g (2 x 100 g)',
      stock: 80,
      sku: 'JS-DM-200',
      isFeatured: true,
      isBestSeller: true,
      isActive: true,
      ingredients: coreIngredients,
      howToUse: 'Follow the directions printed on the product packaging for daily morning and evening oral care.',
      storage: 'Store in a cool, dry place with lids tightly sealed.',
      manufacturingInfo: 'JEEVAN SHAILI PVT. LTD., Bangalipura, Banda, Uttar Pradesh - 210001, India',
      expiryInfo: 'Best before 24 months from manufacturing date.',
      tags: ['family pack', 'combo', 'ayurvedic', 'dant manjan', 'value']
    },
    {
      name: 'Jeevan Shaili Ayurvedic Dant Manjan — Travel & Trial Jar',
      slug: 'jeevan-shaili-dant-manjan-travel-pack',
      shortDescription: 'Compact 50 g travel-friendly jar of our traditional herbal tooth powder.',
      description: 'Convenient 50 g jar ideal for travel or trying Jeevan Shaili Ayurvedic Dant Manjan for the first time. Crafted with the same 35+ botanical blend.',
      category: travelCat._id,
      images: [PACKAGING_IMAGE, PRIMARY_PRODUCT_IMAGE],
      price: 110,
      salePrice: 89,
      volume: '50 g',
      stock: 150,
      sku: 'JS-DM-050',
      isFeatured: true,
      isBestSeller: false,
      isActive: true,
      ingredients: coreIngredients,
      howToUse: 'Follow the directions printed on the product packaging.',
      storage: 'Keep tightly sealed in a dry place.',
      manufacturingInfo: 'JEEVAN SHAILI PVT. LTD., Bangalipura, Banda, Uttar Pradesh - 210001, India',
      expiryInfo: 'Best before 24 months from manufacturing date.',
      tags: ['travel pack', 'starter', '50g', 'dant manjan']
    },
    {
      name: 'Jeevan Shaili Ayurvedic Dant Manjan — Complete Household Bundle (3 Jars)',
      slug: 'jeevan-shaili-dant-manjan-household-bundle',
      shortDescription: 'Three 100 g jars (300 g total) for extended family oral wellness with maximum savings.',
      description: 'Our highest-value household pack containing 3 sealed 100 g jars of Jeevan Shaili Ayurvedic Dant Manjan, dispatched fresh from our Banda facility.',
      category: familyCat._id,
      images: [PRIMARY_PRODUCT_IMAGE, PACKAGING_IMAGE],
      price: 597,
      salePrice: 399,
      volume: '300 g (3 x 100 g)',
      stock: 60,
      sku: 'JS-DM-300',
      isFeatured: false,
      isBestSeller: true,
      isActive: true,
      ingredients: coreIngredients,
      howToUse: 'Follow the directions printed on the product packaging.',
      storage: 'Keep unopened jars in a cool, dry cabinet.',
      manufacturingInfo: 'JEEVAN SHAILI PVT. LTD., Bangalipura, Banda, Uttar Pradesh - 210001, India',
      expiryInfo: 'Best before 24 months from manufacturing date.',
      tags: ['bundle', 'household', 'combo', 'bestseller']
    }
  ];

  for (const prodDef of productDefinitions) {
    const existing = await Product.findOne({ slug: prodDef.slug });
    if (!existing) {
      await Product.create(prodDef);
    } else if (existing.price === 0 && existing.stock === 0) {
      await Product.findByIdAndUpdate(existing._id, prodDef);
    }
  }

  // Seed default coupons if missing
  const couponDefinitions = [
    {
      code: 'AYURVEDA50',
      type: 'fixed' as const,
      value: 50,
      minOrderValue: 299,
      usageLimit: 500,
      isActive: true,
      description: 'Flat ₹50 off on Ayurvedic oral care orders of ₹299 or more'
    },
    {
      code: 'WELCOME10',
      type: 'percentage' as const,
      value: 10,
      minOrderValue: 149,
      maxDiscount: 100,
      usageLimit: 1000,
      isActive: true,
      description: '10% off (up to ₹100) on your Jeevan Shaili Ayurveda order'
    }
  ];

  for (const cpn of couponDefinitions) {
    const exists = await Coupon.findOne({ code: cpn.code });
    if (!exists) {
      await Coupon.create(cpn);
    }
  }

  // Seed educational blog articles if missing
  const blogDefinitions = [
    {
      title: 'Why Traditional Ayurvedic Dant Manjan Remains Timeless in Daily Dinacharya',
      slug: 'ayurvedic-dant-manjan-daily-dinacharya',
      excerpt: 'Explore how classical herbs like Babool, Neem, Mulethi, and Clove have shaped traditional Indian oral care for generations.',
      content: 'In Ayurveda, morning oral hygiene is a cornerstone of Dinacharya (daily routine). Unlike modern synthetic pastes packed with artificial foaming agents, traditional Dant Manjan uses finely milled barks, leaves, spices, and natural mineral salts.\n\nAt Jeevan Shaili Ayurveda in Banda, Uttar Pradesh, our formulation brings together over 35 time-honored botanicals—including Babool, Neem, Triphala, Mulethi, Laung, and Bhimseni Camphor—crafted for clean, balanced daily oral care.\n\nAlways follow the directions printed on the product packaging and consult a dental professional if you have specific dental concerns.',
      image: PRIMARY_PRODUCT_IMAGE,
      author: 'Jeevan Shaili Ayurveda Editorial',
      tags: ['Ayurveda', 'Dant Manjan', 'Dinacharya'],
      isPublished: true,
      publishedAt: new Date()
    },
    {
      title: 'Understanding Key Herbs in Herbal Tooth Powder: Babool, Neem & Mulethi',
      slug: 'key-herbs-babool-neem-mulethi-oral-care',
      excerpt: 'A transparent look at the signature botanicals featured in Jeevan Shaili Ayurvedic Dant Manjan.',
      content: 'Choosing an oral care product begins with knowing what goes into it. Babool (Acacia arabica) bark has been traditionally valued as a natural astringent in Indian oral care.\n\nNeem (Azadirachta indica) brings natural cleansing properties, while Mulethi (Licorice) lends a mild, pleasant botanical sweetness. Combined with Triphala (Amla, Baheda, Harad), Clove, and Mint, these ingredients work harmoniously for daily freshness.\n\nVisit our Ingredients page to inspect every brand-listed ingredient and its quantity.',
      image: SECONDARY_PRODUCT_IMAGE,
      author: 'Jeevan Shaili Ayurveda Editorial',
      tags: ['Herbal Wellness', 'Oral Care', 'Ayurveda'],
      isPublished: true,
      publishedAt: new Date()
    }
  ];

  for (const b of blogDefinitions) {
    const exists = await Blog.findOne({ slug: b.slug });
    if (!exists) {
      await Blog.create(b);
    }
  }

  // Brand identity defaults (insert only if missing so admin edits are preserved)
  const requiredBrandSettings = [
    ['brandName', 'Jeevan Shaili Ayurveda'],
    ['companyName', 'JEEVAN SHAILI PVT. LTD.'],
    ['tagline', 'आयुर्वेद का वरदान, सम्पूर्ण दाँतों का समाधान'],
    ['phone', '+91 7607033877'],
    ['email', 'jeevanshailipvtltd@gmail.com'],
    ['location', 'BANGALIPURA, BANDA, UTTAR PRADESH - 210001, INDIA']
  ] as const;
  for (const [key, value] of requiredBrandSettings) {
    await WebsiteSettings.findOneAndUpdate(
      { key },
      { $setOnInsert: { key, value } },
      { upsert: true, new: true }
    );
  }

  // Operational store defaults (only insert if missing so admin choices are preserved)
  const defaultOperationalSettings = [
    ['shippingCharge', 49],
    ['freeShippingMinimum', 499],
    ['codEnabled', true]
  ] as const;
  for (const [key, value] of defaultOperationalSettings) {
    const exists = await WebsiteSettings.findOne({ key });
    if (!exists) {
      await WebsiteSettings.create({ key, value });
    }
  }

  await mongoose.disconnect();
  console.log('Jeevan Shaili Ayurveda database seed completed.');
}

seed().catch(async (error) => {
  console.error('Seed failed:', error);
  await mongoose.disconnect();
  process.exitCode = 1;
});

import { Router, Request, Response } from 'express';
import mongoose from 'mongoose';
import { Cart } from '../models/Cart';
import { IProduct, Product } from '../models/Product';

const router = Router();
const CART_ID_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const MAX_CART_ITEMS = 50;

const isValidCartId = (cartId: string) => CART_ID_PATTERN.test(cartId);

const serializeCartItem = (item: { product: IProduct; quantity: number }) => ({
  productId: item.product._id.toString(),
  name: item.product.name,
  slug: item.product.slug,
  price: item.product.price,
  salePrice: item.product.salePrice,
  image: item.product.image || item.product.images?.[0] || '',
  volume: item.product.volume || '100 g',
  quantity: Math.min(item.quantity, item.product.stock),
  maxStock: item.product.stock
});

router.get('/:cartId', async (req: Request, res: Response): Promise<void> => {
  try {
    if (!isValidCartId(req.params.cartId)) {
      res.status(400).json({ success: false, message: 'Invalid cart identifier' });
      return;
    }

    const cart = await Cart.findOne({ cartId: req.params.cartId })
      .populate<{ items: Array<{ product: IProduct | null; quantity: number }> }>('items.product');
    if (!cart) {
      res.json({ success: true, data: { exists: false, items: [], couponCode: null } });
      return;
    }

    const availableItems = cart.items
      .filter((item) => item.product && item.product.isActive && item.product.stock > 0 && item.product.price > 0)
      .map((item) => serializeCartItem(item));

    const unavailableCount = cart.items.length - availableItems.length;
    const stockChanged = cart.items.some((item) =>
      item.product && item.product.stock < item.quantity
    );
    if (unavailableCount > 0 || stockChanged) {
      await Cart.updateOne(
        { _id: cart._id },
        {
          $set: {
            items: availableItems.map((item) => ({
              product: new mongoose.Types.ObjectId(item.productId),
              quantity: item.quantity
            }))
          }
        }
      );
    }

    res.json({
      success: true,
      data: {
        exists: true,
        items: availableItems,
        couponCode: cart.couponCode || null,
        warning: unavailableCount > 0
          ? `${unavailableCount} unavailable product${unavailableCount === 1 ? ' was' : 's were'} removed from your cart.`
          : stockChanged ? 'Cart quantities were adjusted to match current stock.' : null
      }
    });
  } catch (error: any) {
    console.error('Cart load error:', error);
    res.status(500).json({ success: false, message: error.message || 'Unable to load cart' });
  }
});

router.put('/:cartId', async (req: Request, res: Response): Promise<void> => {
  try {
    const { cartId } = req.params;
    const { items, couponCode } = req.body;

    if (!isValidCartId(cartId)) {
      res.status(400).json({ success: false, message: 'Invalid cart identifier' });
      return;
    }

    if (!Array.isArray(items) || items.length > MAX_CART_ITEMS) {
      res.status(400).json({ success: false, message: `Cart must contain no more than ${MAX_CART_ITEMS} items` });
      return;
    }

    if (couponCode !== undefined && couponCode !== null && (typeof couponCode !== 'string' || couponCode.length > 50)) {
      res.status(400).json({ success: false, message: 'Invalid coupon code' });
      return;
    }

    const requestedItems: { productId: string; quantity: number }[] = [];
    const seenProductIds = new Set<string>();
    for (const item of items) {
      const productId = typeof item?.productId === 'string' ? item.productId : '';
      const quantity = Number(item?.quantity);
      if (!mongoose.isValidObjectId(productId) || !Number.isInteger(quantity) || quantity < 1) {
        res.status(400).json({ success: false, message: 'Cart contains an invalid product or quantity' });
        return;
      }
      if (seenProductIds.has(productId)) {
        res.status(400).json({ success: false, message: 'Cart contains a duplicate product' });
        return;
      }
      seenProductIds.add(productId);
      requestedItems.push({ productId, quantity });
    }

    const products = await Product.find({
      _id: { $in: requestedItems.map((item) => item.productId) },
      isActive: true
    });
    const productById = new Map(products.map((product) => [product._id.toString(), product]));

    for (const item of requestedItems) {
      const product = productById.get(item.productId);
      if (!product || product.price <= 0 || product.stock < item.quantity) {
        res.status(409).json({
          success: false,
          message: product
            ? product.price <= 0
              ? `Pricing is not configured for "${product.name}".`
              : `Only ${product.stock} units of "${product.name}" are currently available.`
            : 'A selected product is no longer available.'
        });
        return;
      }
    }

    const couponCodeValue = typeof couponCode === 'string' && couponCode.trim()
      ? couponCode.trim().toUpperCase()
      : null;
    const update: {
      $set: { items: { product: mongoose.Types.ObjectId; quantity: number }[]; couponCode?: string };
      $unset?: { couponCode: 1 };
    } = {
      $set: {
        items: requestedItems.map((item) => ({
          product: new mongoose.Types.ObjectId(item.productId),
          quantity: item.quantity
        }))
      }
    };
    if (couponCodeValue) update.$set.couponCode = couponCodeValue;
    else update.$unset = { couponCode: 1 };

    const savedCart = await Cart.findOneAndUpdate(
      { cartId },
      update,
      { new: true, upsert: true, runValidators: true, setDefaultsOnInsert: true }
    );

    res.json({
      success: true,
      data: {
        items: requestedItems.map((item) => ({
          product: productById.get(item.productId)!,
          quantity: item.quantity
        })).map(serializeCartItem),
        couponCode: savedCart.couponCode || null
      }
    });
  } catch (error: any) {
    console.error('Cart save error:', error);
    res.status(500).json({ success: false, message: error.message || 'Unable to save cart' });
  }
});

export default router;

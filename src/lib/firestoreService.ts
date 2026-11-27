import {
  collection,
  deleteDoc,
  deleteField,
  doc,
  getDoc,
  getDocs,
  query,
  serverTimestamp,
  setDoc,
  Timestamp,
  updateDoc,
  where,
  writeBatch,
} from 'firebase/firestore';
import { auth, db, handleFirestoreError, OperationType } from './firebase';
import {
  BOOTSTRAPPED_ADMIN_EMAIL,
  INITIAL_CATEGORIES,
  INITIAL_PRODUCTS,
  SAMPLE_PRICE_MATRIX,
  SAMPLE_SHOPS,
  sanitizeSlugId,
  toMillis,
} from '../data/initialCatalog';
import type {
  ApprovalStatus,
  Category,
  Product,
  SampleShopKey,
  SampleShopPrice,
  Shop,
  ShopPrice,
  ShoppingList,
  ShoppingListItem,
  UserProfile,
  UserRole,
} from '../types/domain';

export async function uploadImageFile(file: File): Promise<string> {
  const user = auth.currentUser;
  if (!user) {
    throw new Error('Please sign in before uploading an image.');
  }

  const allowedTypes = ['image/jpeg', 'image/png', 'image/webp'];
  if (!allowedTypes.includes(file.type)) {
    throw new Error('Only JPG, PNG, and WEBP image files are allowed.');
  }
  if (file.size > 8 * 1024 * 1024) {
    throw new Error('Image file must be smaller than 8 MB.');
  }

  const compressedBase64 = await compressImageToBase64(file);
  const idToken = await user.getIdToken();

  const res = await fetch('/api/upload', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${idToken}`,
    },
    body: JSON.stringify({
      dataBase64: compressedBase64,
      mimeType: 'image/jpeg',
    }),
  });

  const payload = (await res.json()) as { url?: string; error?: string };
  if (!res.ok || !payload.url) {
    throw new Error(payload.error || 'Failed to upload image.');
  }
  return payload.url;
}

function compressImageToBase64(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('Could not read the selected image file.'));
    reader.onload = () => {
      const img = new Image();
      img.onerror = () => reject(new Error('Invalid image file.'));
      img.onload = () => {
        const maxDim = 1200;
        let width = img.width;
        let height = img.height;
        if (width > maxDim || height > maxDim) {
          if (width >= height) {
            height = Math.round((height * maxDim) / width);
            width = maxDim;
          } else {
            width = Math.round((width * maxDim) / height);
            height = maxDim;
          }
        }
        const canvas = document.createElement('canvas');
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          reject(new Error('Canvas context unavailable.'));
          return;
        }
        ctx.drawImage(img, 0, 0, width, height);
        const dataUrl = canvas.toDataURL('image/jpeg', 0.82);
        resolve(dataUrl);
      };
      img.src = String(reader.result);
    };
    reader.readAsDataURL(file);
  });
}

export async function checkIsAdmin(uid: string, email?: string | null, emailVerified?: boolean): Promise<boolean> {
  if (emailVerified && email === BOOTSTRAPPED_ADMIN_EMAIL) {
    return true;
  }
  try {
    const snap = await getDoc(doc(db, 'admins', uid));
    return snap.exists();
  } catch {
    return false;
  }
}

export async function fetchUserProfile(uid: string): Promise<UserProfile | null> {
  const path = `profiles/${uid}`;
  try {
    const snap = await getDoc(doc(db, 'profiles', uid));
    if (!snap.exists()) return null;
    return snap.data() as UserProfile;
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, path);
  }
}

const pendingProfileCreations = new Map<string, Promise<UserProfile>>();

export async function createUserProfile(input: {
  uid: string;
  fullName: string;
  email: string;
  phone: string;
  role: Extract<UserRole, 'customer' | 'shop_owner'>;
  preferredLocationName?: string;
  preferredLat?: number;
  preferredLng?: number;
}): Promise<UserProfile> {
  const existingFlight = pendingProfileCreations.get(input.uid);
  if (existingFlight) {
    return existingFlight;
  }

  const task = (async (): Promise<UserProfile> => {
    const path = `profiles/${input.uid}`;
    try {
      if (auth.currentUser && auth.currentUser.uid === input.uid) {
        await auth.currentUser.getIdToken();
      }
      const existingSnap = await getDoc(doc(db, 'profiles', input.uid));
      if (existingSnap.exists()) {
        return existingSnap.data() as UserProfile;
      }

      const safeName = (input.fullName || '').trim().slice(0, 120) || 'Chennai User';
      const safeEmail =
        (input.email || '').trim().slice(0, 160) ||
        auth.currentUser?.email ||
        'user@nearbyprice.in';
      const safePhone = (input.phone || '').trim().slice(0, 24);

      const payload: Record<string, unknown> = {
        uid: input.uid,
        fullName: safeName,
        email: safeEmail,
        phone: safePhone,
        role: input.role,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      };
      if (input.preferredLocationName) {
        payload.preferredLocationName = input.preferredLocationName.trim().slice(0, 160);
      }
      if (typeof input.preferredLat === 'number') {
        payload.preferredLat = input.preferredLat;
      }
      if (typeof input.preferredLng === 'number') {
        payload.preferredLng = input.preferredLng;
      }
      await setDoc(doc(db, 'profiles', input.uid), payload);
      return (await fetchUserProfile(input.uid)) as UserProfile;
    } catch (error) {
      handleFirestoreError(error, OperationType.CREATE, path);
    }
  })();

  pendingProfileCreations.set(input.uid, task);
  try {
    return await task;
  } finally {
    pendingProfileCreations.delete(input.uid);
  }
}

export async function updateUserProfile(
  existing: UserProfile,
  updates: {
    fullName: string;
    phone: string;
    preferredLocationName?: string;
    preferredLat?: number;
    preferredLng?: number;
  }
): Promise<UserProfile> {
  const path = `profiles/${existing.uid}`;
  try {
    const payload: Record<string, unknown> = {
      uid: existing.uid,
      fullName: updates.fullName.trim().slice(0, 120),
      email: existing.email,
      phone: updates.phone.trim().slice(0, 24),
      role: existing.role,
      createdAt: existing.createdAt ?? serverTimestamp(),
      updatedAt: serverTimestamp(),
    };
    if (updates.preferredLocationName !== undefined) {
      payload.preferredLocationName = updates.preferredLocationName.trim().slice(0, 160);
    } else if (existing.preferredLocationName !== undefined) {
      payload.preferredLocationName = existing.preferredLocationName;
    }
    if (typeof updates.preferredLat === 'number') {
      payload.preferredLat = updates.preferredLat;
    } else if (typeof existing.preferredLat === 'number') {
      payload.preferredLat = existing.preferredLat;
    }
    if (typeof updates.preferredLng === 'number') {
      payload.preferredLng = updates.preferredLng;
    } else if (typeof existing.preferredLng === 'number') {
      payload.preferredLng = existing.preferredLng;
    }
    await updateDoc(doc(db, 'profiles', existing.uid), payload);
    return (await fetchUserProfile(existing.uid)) as UserProfile;
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function fetchCategories(): Promise<Category[]> {
  try {
    const snap = await getDocs(collection(db, 'categories'));
    const items = snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<Category, 'id'>) }));
    return items.sort((a, b) => a.sortOrder - b.sortOrder);
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'categories');
  }
}

export async function fetchProducts(): Promise<Product[]> {
  try {
    const snap = await getDocs(collection(db, 'products'));
    return snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<Product, 'id'>) }));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'products');
  }
}

export async function fetchApprovedShops(): Promise<Shop[]> {
  try {
    const q = query(collection(db, 'shops'), where('status', '==', 'approved'));
    const snap = await getDocs(q);
    return snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<Shop, 'id'>) }));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'shops');
  }
}

export async function fetchApprovedActivePrices(): Promise<ShopPrice[]> {
  try {
    const q = query(collection(db, 'shop_prices'), where('status', '==', 'approved'));
    const snap = await getDocs(q);
    const now = Date.now();
    return snap.docs
      .map((d) => ({ id: d.id, ...(d.data() as Omit<ShopPrice, 'id'>) }))
      .filter((p) => {
        const expMs = toMillis(p.expiresAt);
        return expMs === 0 || expMs > now;
      });
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'shop_prices');
  }
}

export async function fetchOwnerShops(ownerUid: string): Promise<Shop[]> {
  try {
    const q = query(collection(db, 'shops'), where('ownerUid', '==', ownerUid));
    const snap = await getDocs(q);
    return snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<Shop, 'id'>) }));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'shops');
  }
}

export async function createShop(input: {
  ownerUid: string;
  ownerName: string;
  shopName: string;
  businessPhone: string;
  address: string;
  area: string;
  lat: number;
  lng: number;
  photoUrl: string;
  status?: 'pending' | 'approved';
}): Promise<Shop> {
  const shopId = sanitizeSlugId('shop', input.shopName);
  const path = `shops/${shopId}`;
  try {
    await setDoc(doc(db, 'shops', shopId), {
      ownerUid: input.ownerUid,
      ownerName: input.ownerName.trim().slice(0, 120),
      shopName: input.shopName.trim().slice(0, 120),
      businessPhone: input.businessPhone.trim().slice(0, 24),
      address: input.address.trim().slice(0, 300),
      area: input.area.trim().slice(0, 100),
      lat: input.lat,
      lng: input.lng,
      photoUrl: input.photoUrl.trim().slice(0, 500),
      status: input.status || 'pending',
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    const created = await getDoc(doc(db, 'shops', shopId));
    return { id: created.id, ...(created.data() as Omit<Shop, 'id'>) };
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function updateShopDetails(
  existing: Shop,
  updates: {
    ownerName: string;
    shopName: string;
    businessPhone: string;
    address: string;
    area: string;
    lat: number;
    lng: number;
    photoUrl: string;
  }
): Promise<void> {
  const path = `shops/${existing.id}`;
  try {
    const payload: Record<string, unknown> = {
      ownerUid: existing.ownerUid,
      ownerName: updates.ownerName.trim().slice(0, 120),
      shopName: updates.shopName.trim().slice(0, 120),
      businessPhone: updates.businessPhone.trim().slice(0, 24),
      address: updates.address.trim().slice(0, 300),
      area: updates.area.trim().slice(0, 100),
      lat: updates.lat,
      lng: updates.lng,
      photoUrl: updates.photoUrl.trim().slice(0, 500),
      status: existing.status,
      createdAt: existing.createdAt ?? serverTimestamp(),
      updatedAt: serverTimestamp(),
    };
    if (existing.rejectionReason) {
      payload.rejectionReason = existing.rejectionReason;
    }
    await updateDoc(doc(db, 'shops', existing.id), payload);
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function fetchOwnerPrices(ownerUid: string): Promise<ShopPrice[]> {
  try {
    const q = query(collection(db, 'shop_prices'), where('shopOwnerUid', '==', ownerUid));
    const snap = await getDocs(q);
    return snap.docs
      .map((d) => ({ id: d.id, ...(d.data() as Omit<ShopPrice, 'id'>) }))
      .sort((a, b) => toMillis(b.updatedAt) - toMillis(a.updatedAt));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'shop_prices');
  }
}

export async function submitShopPrice(input: {
  shop: Shop;
  product: Product;
  price: number;
  unit: string;
  validDays: number;
  priceImageUrl?: string;
  status?: 'pending' | 'approved';
}): Promise<void> {
  const priceId = sanitizeSlugId('price', `${input.shop.id}_${input.product.id}`);
  const path = `shop_prices/${priceId}`;
  const days = Math.max(1, Math.min(30, input.validDays));
  const expiresDate = new Date(Date.now() + days * 24 * 60 * 60 * 1000);
  try {
    const payload: Record<string, unknown> = {
      shopId: input.shop.id,
      shopName: input.shop.shopName.slice(0, 120),
      shopOwnerUid: input.shop.ownerUid,
      productId: input.product.id,
      productName: input.product.name.slice(0, 100),
      unit: input.unit.trim().slice(0, 30),
      price: Number(input.price),
      status: input.status || 'pending',
      expiresAt: Timestamp.fromDate(expiresDate),
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    };
    if (input.priceImageUrl?.trim()) {
      payload.priceImageUrl = input.priceImageUrl.trim().slice(0, 500);
    }
    await setDoc(doc(db, 'shop_prices', priceId), payload);
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function updateOwnerShopPrice(
  existing: ShopPrice,
  updates: { price: number; unit: string; validDays: number; priceImageUrl?: string }
): Promise<void> {
  const path = `shop_prices/${existing.id}`;
  const days = Math.max(1, Math.min(30, updates.validDays));
  const expiresDate = new Date(Date.now() + days * 24 * 60 * 60 * 1000);
  try {
    const payload: Record<string, unknown> = {
      shopId: existing.shopId,
      shopName: existing.shopName,
      shopOwnerUid: existing.shopOwnerUid,
      productId: existing.productId,
      productName: existing.productName,
      unit: updates.unit.trim().slice(0, 30),
      price: Number(updates.price),
      status: 'pending',
      expiresAt: Timestamp.fromDate(expiresDate),
      createdAt: existing.createdAt ?? serverTimestamp(),
      updatedAt: serverTimestamp(),
    };
    const nextImageUrl =
      updates.priceImageUrl !== undefined ? updates.priceImageUrl : existing.priceImageUrl;
    if (nextImageUrl !== undefined) {
      payload.priceImageUrl = nextImageUrl.trim().slice(0, 500);
    }
    await updateDoc(doc(db, 'shop_prices', existing.id), payload);
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function bulkUpsertShopPrices(input: {
  shop: Shop;
  items: Array<{ product: Product; price: number; unit: string; priceImageUrl?: string }>;
  validDays: number;
  status: 'pending' | 'approved';
  existingPrices?: ShopPrice[];
  isAdminActor?: boolean;
}): Promise<{ created: number; updated: number }> {
  const days = Math.max(1, Math.min(30, input.validDays));
  const expiresDate = new Date(Date.now() + days * 24 * 60 * 60 * 1000);
  const expiresTs = Timestamp.fromDate(expiresDate);

  const existingByProduct = new Map<string, ShopPrice>();
  for (const p of input.existingPrices || []) {
    if (p.shopId === input.shop.id) {
      existingByProduct.set(p.productId, p);
    }
  }

  let created = 0;
  let updated = 0;
  let batch = writeBatch(db);
  let opsInBatch = 0;

  const commitQueue: ReturnType<typeof writeBatch>[] = [];
  const ensureBatchSpace = () => {
    if (opsInBatch >= 400) {
      commitQueue.push(batch);
      batch = writeBatch(db);
      opsInBatch = 0;
    }
  };

  for (const item of input.items) {
    const cleanPrice = Number(item.price);
    if (Number.isNaN(cleanPrice) || cleanPrice <= 0 || cleanPrice > 100000) continue;

    const existing = existingByProduct.get(item.product.id);
    if (existing) {
      ensureBatchSpace();
      const payload: Record<string, unknown> = {
        shopId: existing.shopId,
        shopName: existing.shopName,
        shopOwnerUid: existing.shopOwnerUid,
        productId: existing.productId,
        productName: existing.productName,
        unit: item.unit.trim().slice(0, 30) || item.product.unit,
        price: cleanPrice,
        status: input.isAdminActor ? input.status : 'pending',
        expiresAt: expiresTs,
        createdAt: existing.createdAt ?? serverTimestamp(),
        updatedAt: serverTimestamp(),
      };
      if (input.isAdminActor) {
        payload.rejectionReason = '';
      }
      const nextImg = item.priceImageUrl !== undefined ? item.priceImageUrl : existing.priceImageUrl;
      if (nextImg !== undefined) {
        payload.priceImageUrl = nextImg.trim().slice(0, 500);
      }
      const ref = doc(db, 'shop_prices', existing.id);
      batch.update(ref, payload);
      opsInBatch += 1;
      updated += 1;
    } else {
      ensureBatchSpace();
      const priceId = sanitizeSlugId('price', `${input.shop.id}_${item.product.id}`);
      const payload: Record<string, unknown> = {
        shopId: input.shop.id,
        shopName: input.shop.shopName.slice(0, 120),
        shopOwnerUid: input.shop.ownerUid,
        productId: item.product.id,
        productName: item.product.name.slice(0, 100),
        unit: item.unit.trim().slice(0, 30) || item.product.unit,
        price: cleanPrice,
        status: input.status,
        expiresAt: expiresTs,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      };
      if (item.priceImageUrl?.trim()) {
        payload.priceImageUrl = item.priceImageUrl.trim().slice(0, 500);
      }
      const ref = doc(db, 'shop_prices', priceId);
      batch.set(ref, payload);
      opsInBatch += 1;
      created += 1;
    }
  }

  if (opsInBatch > 0) {
    commitQueue.push(batch);
  }

  try {
    for (const b of commitQueue) {
      await b.commit();
    }
    return { created, updated };
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, 'shop_prices');
  }
}

export async function deleteShopPrice(priceId: string): Promise<void> {
  const path = `shop_prices/${priceId}`;
  try {
    await deleteDoc(doc(db, 'shop_prices', priceId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function fetchOrCreateShoppingList(ownerUid: string): Promise<ShoppingList> {
  const q = query(collection(db, 'shopping_lists'), where('ownerUid', '==', ownerUid));
  try {
    const snap = await getDocs(q);
    if (!snap.empty) {
      const first = snap.docs[0];
      return { id: first.id, ...(first.data() as Omit<ShoppingList, 'id'>) };
    }
    const listId = `list_${ownerUid.replace(/[^a-zA-Z0-9_-]/g, '_').slice(0, 60)}`;
    await setDoc(doc(db, 'shopping_lists', listId), {
      ownerUid,
      name: 'Weekly Chennai Groceries',
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    const created = await getDoc(doc(db, 'shopping_lists', listId));
    return { id: created.id, ...(created.data() as Omit<ShoppingList, 'id'>) };
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, 'shopping_lists');
  }
}

export async function updateShoppingListName(existing: ShoppingList, name: string): Promise<void> {
  const path = `shopping_lists/${existing.id}`;
  try {
    await updateDoc(doc(db, 'shopping_lists', existing.id), {
      name: name.trim().slice(0, 100) || 'My Grocery List',
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function fetchShoppingListItems(
  listId: string,
  ownerUid: string
): Promise<ShoppingListItem[]> {
  const path = `shopping_lists/${listId}/items`;
  try {
    const q = query(collection(db, 'shopping_lists', listId, 'items'), where('ownerUid', '==', ownerUid));
    const snap = await getDocs(q);
    return snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<ShoppingListItem, 'id'>) }));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function upsertShoppingListItem(
  listId: string,
  ownerUid: string,
  product: Product,
  quantity: number,
  existingItem?: ShoppingListItem,
  incrementBy?: number
): Promise<void> {
  const rawItemId =
    existingItem && !existingItem.id.startsWith('guest_')
      ? existingItem.id
      : `item_${product.id.replace(/[^a-zA-Z0-9_-]/g, '_')}`;
  const itemId = rawItemId.slice(0, 128);
  const path = `shopping_lists/${listId}/items/${itemId}`;
  const listRef = doc(db, 'shopping_lists', listId);
  const itemRef = doc(db, 'shopping_lists', listId, 'items', itemId);

  try {
    const listSnap = await getDoc(listRef);
    if (!listSnap.exists()) {
      await setDoc(listRef, {
        ownerUid,
        name: 'Weekly Chennai Groceries',
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }

    const itemSnap = await getDoc(itemRef);
    if (itemSnap.exists()) {
      const serverData = itemSnap.data() as Partial<ShoppingListItem>;
      const targetQty =
        typeof incrementBy === 'number'
          ? (typeof serverData.quantity === 'number' ? serverData.quantity : 0) + incrementBy
          : quantity;
      const clampedQty = Math.max(0.5, Math.min(500, targetQty));
      await updateDoc(itemRef, {
        productName: (product.name || serverData.productName || 'Grocery Item').slice(0, 100),
        unit: (product.unit || serverData.unit || '1 kg').slice(0, 30),
        quantity: clampedQty,
        updatedAt: serverTimestamp(),
      });
    } else {
      const clampedQty = Math.max(
        0.5,
        Math.min(500, typeof incrementBy === 'number' ? incrementBy : quantity)
      );
      await setDoc(itemRef, {
        listId,
        ownerUid,
        productId: product.id,
        productName: (product.name || 'Grocery Item').slice(0, 100),
        unit: (product.unit || '1 kg').slice(0, 30),
        quantity: clampedQty,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function removeShoppingListItem(listId: string, itemId: string): Promise<void> {
  const path = `shopping_lists/${listId}/items/${itemId}`;
  try {
    await deleteDoc(doc(db, 'shopping_lists', listId, 'items', itemId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

// Admin operations
export async function fetchAllProfilesAdmin(): Promise<UserProfile[]> {
  try {
    const snap = await getDocs(collection(db, 'profiles'));
    return snap.docs.map((d) => d.data() as UserProfile);
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'profiles');
  }
}

export async function fetchAllShopsAdmin(): Promise<Shop[]> {
  try {
    const snap = await getDocs(collection(db, 'shops'));
    return snap.docs
      .map((d) => ({ id: d.id, ...(d.data() as Omit<Shop, 'id'>) }))
      .sort((a, b) => toMillis(b.createdAt) - toMillis(a.createdAt));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'shops');
  }
}

export async function updateShopStatusAdmin(
  shop: Shop,
  status: ApprovalStatus,
  rejectionReason?: string
): Promise<void> {
  const path = `shops/${shop.id}`;
  try {
    const payload: Record<string, unknown> = {
      ownerUid: shop.ownerUid,
      ownerName: shop.ownerName,
      shopName: shop.shopName,
      businessPhone: shop.businessPhone,
      address: shop.address,
      area: shop.area,
      lat: shop.lat,
      lng: shop.lng,
      photoUrl: shop.photoUrl,
      status,
      rejectionReason: status === 'rejected' ? (rejectionReason || 'Rejected by administrator.').slice(0, 240) : '',
      createdAt: shop.createdAt ?? serverTimestamp(),
      updatedAt: serverTimestamp(),
    };
    await updateDoc(doc(db, 'shops', shop.id), payload);
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function fetchAllPricesAdmin(): Promise<ShopPrice[]> {
  try {
    const snap = await getDocs(collection(db, 'shop_prices'));
    return snap.docs
      .map((d) => ({ id: d.id, ...(d.data() as Omit<ShopPrice, 'id'>) }))
      .sort((a, b) => toMillis(b.updatedAt) - toMillis(a.updatedAt));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'shop_prices');
  }
}

export async function updatePriceStatusAdmin(
  priceDoc: ShopPrice,
  status: ApprovalStatus,
  rejectionReason?: string
): Promise<void> {
  const path = `shop_prices/${priceDoc.id}`;
  try {
    const payload: Record<string, unknown> = {
      shopId: priceDoc.shopId,
      shopName: priceDoc.shopName,
      shopOwnerUid: priceDoc.shopOwnerUid,
      productId: priceDoc.productId,
      productName: priceDoc.productName,
      unit: priceDoc.unit,
      price: priceDoc.price,
      status,
      rejectionReason: status === 'rejected' ? (rejectionReason || 'Rejected by administrator.').slice(0, 240) : '',
      expiresAt: priceDoc.expiresAt,
      createdAt: priceDoc.createdAt ?? serverTimestamp(),
      updatedAt: serverTimestamp(),
    };
    if (priceDoc.priceImageUrl !== undefined) {
      payload.priceImageUrl = priceDoc.priceImageUrl;
    }
    await updateDoc(doc(db, 'shop_prices', priceDoc.id), payload);
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function saveCategoryAdmin(
  input: { id?: string; name: string; description: string; sortOrder: number },
  existing?: Category
): Promise<void> {
  const categoryId = input.id || sanitizeSlugId('cat', input.name);
  const path = `categories/${categoryId}`;
  const slug = input.name
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 60) || 'category';
  try {
    if (existing) {
      await updateDoc(doc(db, 'categories', categoryId), {
        name: input.name.trim().slice(0, 60),
        slug,
        description: input.description.trim().slice(0, 240),
        sortOrder: Math.max(0, Math.min(1000, input.sortOrder)),
        createdAt: existing.createdAt ?? serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    } else {
      await setDoc(doc(db, 'categories', categoryId), {
        name: input.name.trim().slice(0, 60),
        slug,
        description: input.description.trim().slice(0, 240),
        sortOrder: Math.max(0, Math.min(1000, input.sortOrder)),
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function deleteCategoryAdmin(categoryId: string): Promise<void> {
  try {
    await deleteDoc(doc(db, 'categories', categoryId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `categories/${categoryId}`);
  }
}

export async function saveProductAdmin(
  input: {
    id?: string;
    name: string;
    categoryId: string;
    categoryName: string;
    unit: string;
    imageUrl: string;
    imageFocalPoint?: string;
    isPopular: boolean;
    isActive: boolean;
  },
  existing?: Product
): Promise<void> {
  const productId = input.id || sanitizeSlugId('prod', input.name);
  const path = `products/${productId}`;
  try {
    if (existing) {
      await updateDoc(doc(db, 'products', productId), {
        name: input.name.trim().slice(0, 100),
        categoryId: input.categoryId,
        categoryName: input.categoryName.slice(0, 60),
        unit: input.unit.trim().slice(0, 30),
        imageUrl: input.imageUrl.trim().slice(0, 500),
        imageFocalPoint: (input.imageFocalPoint || 'center center').slice(0, 60),
        isPopular: input.isPopular,
        isActive: input.isActive,
        createdAt: existing.createdAt ?? serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    } else {
      await setDoc(doc(db, 'products', productId), {
        name: input.name.trim().slice(0, 100),
        categoryId: input.categoryId,
        categoryName: input.categoryName.slice(0, 60),
        unit: input.unit.trim().slice(0, 30),
        imageUrl: input.imageUrl.trim().slice(0, 500),
        imageFocalPoint: (input.imageFocalPoint || 'center center').slice(0, 60),
        isPopular: input.isPopular,
        isActive: input.isActive,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function deleteProductAdmin(productId: string): Promise<void> {
  try {
    await deleteDoc(doc(db, 'products', productId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `products/${productId}`);
  }
}

export async function approveAllPendingShopsAdmin(pendingShops: Shop[]): Promise<number> {
  if (pendingShops.length === 0) return 0;
  try {
    const batch = writeBatch(db);
    for (const shop of pendingShops) {
      batch.update(doc(db, 'shops', shop.id), {
        ownerUid: shop.ownerUid,
        ownerName: shop.ownerName,
        shopName: shop.shopName,
        businessPhone: shop.businessPhone,
        address: shop.address,
        area: shop.area,
        lat: shop.lat,
        lng: shop.lng,
        photoUrl: shop.photoUrl,
        status: 'approved',
        rejectionReason: '',
        createdAt: shop.createdAt ?? serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }
    await batch.commit();
    return pendingShops.length;
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, 'shops');
  }
}

export async function approveAllPendingPricesAdmin(pendingPrices: ShopPrice[]): Promise<number> {
  if (pendingPrices.length === 0) return 0;
  try {
    const batch = writeBatch(db);
    for (const priceDoc of pendingPrices) {
      const payload: Record<string, unknown> = {
        shopId: priceDoc.shopId,
        shopName: priceDoc.shopName,
        shopOwnerUid: priceDoc.shopOwnerUid,
        productId: priceDoc.productId,
        productName: priceDoc.productName,
        unit: priceDoc.unit,
        price: priceDoc.price,
        status: 'approved',
        rejectionReason: '',
        expiresAt: priceDoc.expiresAt,
        createdAt: priceDoc.createdAt ?? serverTimestamp(),
        updatedAt: serverTimestamp(),
      };
      if (priceDoc.priceImageUrl !== undefined) {
        payload.priceImageUrl = priceDoc.priceImageUrl;
      }
      batch.update(doc(db, 'shop_prices', priceDoc.id), payload);
    }
    await batch.commit();
    return pendingPrices.length;
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, 'shop_prices');
  }
}

export async function seedInitialCatalogIfEmptyAdmin(): Promise<{ seeded: boolean }> {
  const [catSnap, prodSnap] = await Promise.all([
    getDocs(collection(db, 'categories')),
    getDocs(collection(db, 'products')),
  ]);

  const existingCatIds = new Set(catSnap.docs.map((d) => d.id));
  const existingProdMap = new Map(
    prodSnap.docs.map((d) => [d.id, d.data() as Omit<Product, 'id'>])
  );

  const missingCats = INITIAL_CATEGORIES.filter((c) => !existingCatIds.has(c.id));
  const missingProds = INITIAL_PRODUCTS.filter((p) => !existingProdMap.has(p.id));
  const outdatedProds = INITIAL_PRODUCTS.filter((p) => {
    const existing = existingProdMap.get(p.id);
    if (!existing) return false;
    return (
      existing.name !== p.name ||
      existing.unit !== p.unit ||
      existing.imageUrl !== p.imageUrl ||
      existing.categoryId !== p.categoryId ||
      existing.categoryName !== p.categoryName ||
      existing.isActive !== p.isActive
    );
  });

  const deprecatedBuiltIns = ['prod_mango', 'prod_pomegranate'].filter((id) => {
    const existing = existingProdMap.get(id);
    return existing && existing.isActive !== false;
  });

  if (
    missingCats.length === 0 &&
    missingProds.length === 0 &&
    outdatedProds.length === 0 &&
    deprecatedBuiltIns.length === 0
  ) {
    return { seeded: false };
  }

  const batch = writeBatch(db);
  for (const cat of missingCats) {
    batch.set(doc(db, 'categories', cat.id), {
      name: cat.name,
      slug: cat.slug,
      description: cat.description,
      sortOrder: cat.sortOrder,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  }
  for (const prod of missingProds) {
    batch.set(doc(db, 'products', prod.id), {
      name: prod.name,
      categoryId: prod.categoryId,
      categoryName: prod.categoryName,
      unit: prod.unit,
      imageUrl: prod.imageUrl,
      imageFocalPoint: prod.imageFocalPoint || 'center center',
      isPopular: prod.isPopular,
      isActive: prod.isActive,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  }
  for (const prod of outdatedProds) {
    batch.update(doc(db, 'products', prod.id), {
      name: prod.name,
      categoryId: prod.categoryId,
      categoryName: prod.categoryName,
      unit: prod.unit,
      imageUrl: prod.imageUrl,
      imageFocalPoint: prod.imageFocalPoint || 'center center',
      isPopular: prod.isPopular,
      isActive: prod.isActive,
      updatedAt: serverTimestamp(),
    });
  }
  for (const depId of deprecatedBuiltIns) {
    batch.update(doc(db, 'products', depId), {
      isActive: false,
      updatedAt: serverTimestamp(),
    });
  }
  await batch.commit();
  return { seeded: true };
}

// Sample Data (Quickart, Freshmart, Dailymart) — strictly separate from production shop_prices
export async function fetchSamplePrices(): Promise<SampleShopPrice[]> {
  try {
    const snap = await getDocs(collection(db, 'sample_prices'));
    return snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<SampleShopPrice, 'id'>) }));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'sample_prices');
  }
}

export function buildSamplePriceDocId(shopKey: SampleShopKey, productId: string): string {
  const safeProdId = productId.replace(/[^a-zA-Z0-9_-]/g, '_').slice(0, 80);
  return `sample_${shopKey}_${safeProdId}`;
}

export async function upsertSamplePriceEdit(input: {
  shopKey: SampleShopKey;
  shopName: 'Quickart' | 'Freshmart' | 'Dailymart';
  product: Product;
  basePrice: number;
  proposedPrice: number;
  isAdminActor: boolean;
  uid: string;
}): Promise<void> {
  const cleanPrice = Number(input.proposedPrice);
  if (Number.isNaN(cleanPrice) || cleanPrice <= 0 || cleanPrice > 100000) {
    throw new Error('Please enter a valid positive price in ₹.');
  }
  const priceId = buildSamplePriceDocId(input.shopKey, input.product.id);
  const path = `sample_prices/${priceId}`;
  const ref = doc(db, 'sample_prices', priceId);

  try {
    const snap = await getDoc(ref);
    if (!snap.exists()) {
      if (input.isAdminActor) {
        await setDoc(ref, {
          shopKey: input.shopKey,
          shopName: input.shopName,
          productId: input.product.id,
          productName: input.product.name.slice(0, 100),
          unit: input.product.unit.slice(0, 30),
          price: cleanPrice,
          approvalStatus: 'approved',
          isSample: true,
          updatedByUid: input.uid,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      } else {
        await setDoc(ref, {
          shopKey: input.shopKey,
          shopName: input.shopName,
          productId: input.product.id,
          productName: input.product.name.slice(0, 100),
          unit: input.product.unit.slice(0, 30),
          price: Number(input.basePrice) > 0 ? Number(input.basePrice) : cleanPrice,
          pendingPrice: cleanPrice,
          approvalStatus: 'pending',
          isSample: true,
          updatedByUid: input.uid,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      }
      return;
    }

    if (input.isAdminActor) {
      await updateDoc(ref, {
        price: cleanPrice,
        pendingPrice: deleteField(),
        approvalStatus: 'approved',
        unit: input.product.unit.slice(0, 30),
        productName: input.product.name.slice(0, 100),
        updatedByUid: input.uid,
        updatedAt: serverTimestamp(),
      });
    } else {
      await updateDoc(ref, {
        pendingPrice: cleanPrice,
        approvalStatus: 'pending',
        updatedByUid: input.uid,
        updatedAt: serverTimestamp(),
      });
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function approveSamplePriceAdmin(
  priceDoc: SampleShopPrice,
  approve: boolean,
  adminUid: string
): Promise<void> {
  const path = `sample_prices/${priceDoc.id}`;
  try {
    const nextPrice =
      approve && typeof priceDoc.pendingPrice === 'number' && priceDoc.pendingPrice > 0
        ? priceDoc.pendingPrice
        : priceDoc.price;
    await updateDoc(doc(db, 'sample_prices', priceDoc.id), {
      price: nextPrice,
      pendingPrice: deleteField(),
      approvalStatus: 'approved',
      updatedByUid: adminUid,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function approveAllPendingSamplePricesAdmin(
  pendingDocs: SampleShopPrice[],
  adminUid: string
): Promise<number> {
  if (pendingDocs.length === 0) return 0;
  try {
    const batch = writeBatch(db);
    for (const priceDoc of pendingDocs) {
      const nextPrice =
        typeof priceDoc.pendingPrice === 'number' && priceDoc.pendingPrice > 0
          ? priceDoc.pendingPrice
          : priceDoc.price;
      batch.update(doc(db, 'sample_prices', priceDoc.id), {
        price: nextPrice,
        pendingPrice: deleteField(),
        approvalStatus: 'approved',
        updatedByUid: adminUid,
        updatedAt: serverTimestamp(),
      });
    }
    await batch.commit();
    return pendingDocs.length;
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, 'sample_prices');
  }
}

export async function seedAllSamplePricesAdmin(
  adminUid: string
): Promise<{ created: number; total: number }> {
  try {
    const existingSnap = await getDocs(collection(db, 'sample_prices'));
    const existingIds = new Set(existingSnap.docs.map((d) => d.id));
    const batch = writeBatch(db);
    let created = 0;

    for (const product of INITIAL_PRODUCTS) {
      const matrix = SAMPLE_PRICE_MATRIX[product.id];
      if (!matrix) continue;
      for (const shop of SAMPLE_SHOPS) {
        const docId = buildSamplePriceDocId(shop.key, product.id);
        if (existingIds.has(docId)) continue;
        batch.set(doc(db, 'sample_prices', docId), {
          shopKey: shop.key,
          shopName: shop.name,
          productId: product.id,
          productName: product.name,
          unit: product.unit,
          price: matrix[shop.key],
          approvalStatus: 'approved',
          isSample: true,
          updatedByUid: adminUid,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
        created += 1;
      }
    }

    if (created > 0) {
      await batch.commit();
    }
    return { created, total: INITIAL_PRODUCTS.length * SAMPLE_SHOPS.length };
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, 'sample_prices');
  }
}

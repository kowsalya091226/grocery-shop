import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import {
  calculateDistanceKm,
  CHENNAI_DEFAULT_CENTER,
  formatTimestamp,
  INITIAL_CATEGORIES,
  INITIAL_PRODUCTS,
  SAMPLE_DATA_LAST_UPDATED,
  SAMPLE_PRICE_MATRIX,
  SAMPLE_SHOPS,
  toMillis,
} from '../data/initialCatalog';
import {
  fetchApprovedActivePrices,
  fetchApprovedShops,
  fetchCategories,
  fetchOrCreateShoppingList,
  fetchProducts,
  fetchSamplePrices,
  fetchShoppingListItems,
  removeShoppingListItem,
  updateShoppingListName,
  upsertShoppingListItem,
} from '../lib/firestoreService';
import { useAuth } from './AuthContext';
import type {
  Category,
  GeoLocation,
  Product,
  SampleShopKey,
  SampleShopPrice,
  Shop,
  ShopPrice,
  ShoppingList,
  ShoppingListItem,
} from '../types/domain';

export interface ShopWithDistance extends Shop {
  distanceKm: number;
}

export interface SampleShopEntry {
  key: SampleShopKey;
  shopName: 'Quickart' | 'Freshmart' | 'Dailymart';
  price: number;
  approvalStatus: 'approved' | 'pending';
  pendingPrice?: number;
  updatedAtLabel: string;
  isCheapest: boolean;
}

export interface SampleComparisonResult {
  quickart: number;
  freshmart: number;
  dailymart: number;
  pricesByShop: SampleShopEntry[];
  cheapestKey: SampleShopKey;
  cheapestShopName: 'Quickart' | 'Freshmart' | 'Dailymart';
  cheapestPrice: number;
  highestPrice: number;
  savingsAmount: number;
  lastUpdated: string;
  hasPendingEdit: boolean;
}

const DEPRECATED_BUILTIN_IDS = new Set(['prod_mango', 'prod_pomegranate']);

function mergeBuiltInProducts(dbProds: Product[]): Product[] {
  if (dbProds.length === 0) return INITIAL_PRODUCTS;
  const dbMap = new Map(dbProds.map((p) => [p.id, p]));
  const builtInIds = new Set(INITIAL_PRODUCTS.map((p) => p.id));

  const mergedBuiltIns: Product[] = INITIAL_PRODUCTS.map((def) => {
    const existing = dbMap.get(def.id);
    if (!existing) return def;
    return {
      ...existing,
      name: def.name,
      unit: def.unit,
      categoryId: def.categoryId,
      categoryName: def.categoryName,
      imageUrl: def.imageUrl,
      imageFocalPoint: def.imageFocalPoint,
      isPopular: def.isPopular,
      isActive: true,
    };
  });

  const customProds = dbProds.filter(
    (p) => p.isActive && !builtInIds.has(p.id) && !DEPRECATED_BUILTIN_IDS.has(p.id)
  );

  return [...mergedBuiltIns, ...customProds];
}

function mergeBuiltInCategories(dbCats: Category[]): Category[] {
  if (dbCats.length === 0) return INITIAL_CATEGORIES;
  const dbMap = new Map(dbCats.map((c) => [c.id, c]));
  const builtInIds = new Set(INITIAL_CATEGORIES.map((c) => c.id));
  const merged = INITIAL_CATEGORIES.map((c) => dbMap.get(c.id) || c);
  const extra = dbCats.filter((c) => !builtInIds.has(c.id));
  return [...merged, ...extra].sort((a, b) => a.sortOrder - b.sortOrder);
}

interface CatalogContextValue {
  categories: Category[];
  products: Product[];
  approvedShops: Shop[];
  approvedPrices: ShopPrice[];
  samplePrices: SampleShopPrice[];
  nearbyShops: ShopWithDistance[];
  nearestThreeShops: ShopWithDistance[];
  customerLocation: GeoLocation;
  radiusKm: number;
  setRadiusKm: (km: number) => void;
  setCustomerLocation: (loc: GeoLocation) => void;
  detectBrowserLocation: () => Promise<GeoLocation>;
  locationDetecting: boolean;
  locationError: string | null;
  catalogLoading: boolean;
  catalogError: string | null;
  reloadCatalog: () => Promise<void>;
  getLowestPriceForProduct: (productId: string) => {
    price: ShopPrice;
    shop: ShopWithDistance;
  } | null;
  getPricesForProduct: (productId: string) => Array<{
    price: ShopPrice;
    shop: ShopWithDistance;
  }>;
  getSampleComparisonForProduct: (productId: string) => SampleComparisonResult | null;
  shoppingList: ShoppingList | null;
  listItems: ShoppingListItem[];
  listLoading: boolean;
  addToShoppingList: (product: Product, qty?: number) => Promise<void>;
  updateListItemQuantity: (item: ShoppingListItem, qty: number) => Promise<void>;
  removeListItem: (itemId: string) => Promise<void>;
  renameShoppingList: (name: string) => Promise<void>;
}

const CatalogContext = createContext<CatalogContextValue | null>(null);

export function CatalogProvider({ children }: { children: React.ReactNode }) {
  const { firebaseUser, profile } = useAuth();

  const [categories, setCategories] = useState<Category[]>(INITIAL_CATEGORIES);
  const [products, setProducts] = useState<Product[]>(INITIAL_PRODUCTS);
  const [approvedShops, setApprovedShops] = useState<Shop[]>([]);
  const [approvedPrices, setApprovedPrices] = useState<ShopPrice[]>([]);
  const [samplePrices, setSamplePrices] = useState<SampleShopPrice[]>([]);
  const [catalogLoading, setCatalogLoading] = useState(true);
  const [catalogError, setCatalogError] = useState<string | null>(null);

  const [customerLocation, setCustomerLocation] = useState<GeoLocation>({
    label: CHENNAI_DEFAULT_CENTER.label,
    lat: CHENNAI_DEFAULT_CENTER.lat,
    lng: CHENNAI_DEFAULT_CENTER.lng,
    source: 'default',
  });
  const [radiusKm, setRadiusKm] = useState<number>(5);
  const [locationDetecting, setLocationDetecting] = useState(false);
  const [locationError, setLocationError] = useState<string | null>(null);

  const [shoppingList, setShoppingList] = useState<ShoppingList | null>(null);
  const [listItems, setListItems] = useState<ShoppingListItem[]>([]);
  const [listLoading, setListLoading] = useState(false);

  // Sync preferred location from customer profile when loaded
  useEffect(() => {
    if (
      profile?.preferredLocationName &&
      typeof profile.preferredLat === 'number' &&
      typeof profile.preferredLng === 'number'
    ) {
      setCustomerLocation({
        label: profile.preferredLocationName,
        lat: profile.preferredLat,
        lng: profile.preferredLng,
        source: 'manual',
      });
    }
  }, [profile]);

  const reloadCatalog = useCallback(async () => {
    setCatalogLoading(true);
    setCatalogError(null);
    try {
      const [dbCats, dbProds, dbShops, dbPrices, dbSamplePrices] = await Promise.all([
        fetchCategories(),
        fetchProducts(),
        fetchApprovedShops(),
        fetchApprovedActivePrices(),
        fetchSamplePrices().catch(() => [] as SampleShopPrice[]),
      ]);
      setCategories(mergeBuiltInCategories(dbCats));
      setProducts(mergeBuiltInProducts(dbProds));
      setApprovedShops(dbShops);
      setApprovedPrices(dbPrices);
      setSamplePrices(dbSamplePrices);
    } catch (err) {
      setCatalogError(err instanceof Error ? err.message : 'Unable to load grocery catalogue.');
    } finally {
      setCatalogLoading(false);
    }
  }, []);

  useEffect(() => {
    reloadCatalog();
  }, [reloadCatalog]);

  const detectBrowserLocation = useCallback((): Promise<GeoLocation> => {
    return new Promise((resolve, reject) => {
      if (!navigator.geolocation) {
        const msg =
          'Geolocation is not supported by your browser. Please select a Chennai area manually.';
        setLocationError(msg);
        reject(new Error(msg));
        return;
      }
      setLocationDetecting(true);
      setLocationError(null);
      navigator.geolocation.getCurrentPosition(
        (pos) => {
          const nextLoc: GeoLocation = {
            label: `Current GPS (${pos.coords.latitude.toFixed(4)}, ${pos.coords.longitude.toFixed(4)})`,
            lat: pos.coords.latitude,
            lng: pos.coords.longitude,
            source: 'gps',
          };
          setCustomerLocation(nextLoc);
          setLocationDetecting(false);
          resolve(nextLoc);
        },
        (err) => {
          const msg =
            err.code === err.PERMISSION_DENIED
              ? 'Location permission was denied. Please choose your Chennai locality manually.'
              : 'Could not determine your GPS coordinates. Please pick a Chennai locality manually.';
          setLocationError(msg);
          setLocationDetecting(false);
          reject(new Error(msg));
        },
        { enableHighAccuracy: true, timeout: 8000, maximumAge: 60000 }
      );
    });
  }, []);

  // Load persisted shopping list when verified user is signed in
  useEffect(() => {
    if (!firebaseUser || !firebaseUser.emailVerified) {
      setShoppingList(null);
      return;
    }
    let active = true;
    (async () => {
      setListLoading(true);
      try {
        const list = await fetchOrCreateShoppingList(firebaseUser.uid);
        const items = await fetchShoppingListItems(list.id, firebaseUser.uid);
        if (active) {
          setShoppingList(list);
          setListItems(items);
        }
      } catch (err) {
        console.error('Failed loading shopping list:', err);
      } finally {
        if (active) setListLoading(false);
      }
    })();
    return () => {
      active = false;
    };
  }, [firebaseUser]);

  const nearbyShops = useMemo<ShopWithDistance[]>(() => {
    return approvedShops
      .map((shop) => ({
        ...shop,
        distanceKm: calculateDistanceKm(
          customerLocation.lat,
          customerLocation.lng,
          shop.lat,
          shop.lng
        ),
      }))
      .filter((shop) => shop.distanceKm <= radiusKm)
      .sort((a, b) => a.distanceKm - b.distanceKm);
  }, [approvedShops, customerLocation.lat, customerLocation.lng, radiusKm]);

  const nearestThreeShops = useMemo(() => nearbyShops.slice(0, 3), [nearbyShops]);

  const shopLookup = useMemo(() => {
    const map = new Map<string, ShopWithDistance>();
    for (const shop of approvedShops) {
      map.set(shop.id, {
        ...shop,
        distanceKm: calculateDistanceKm(
          customerLocation.lat,
          customerLocation.lng,
          shop.lat,
          shop.lng
        ),
      });
    }
    return map;
  }, [approvedShops, customerLocation.lat, customerLocation.lng]);

  const getPricesForProduct = useCallback(
    (productId: string) => {
      const results: Array<{ price: ShopPrice; shop: ShopWithDistance }> = [];
      for (const p of approvedPrices) {
        if (p.productId !== productId) continue;
        const shop = shopLookup.get(p.shopId);
        if (!shop) continue;
        results.push({ price: p, shop });
      }
      return results.sort((a, b) => a.price.price - b.price.price);
    },
    [approvedPrices, shopLookup]
  );

  const getLowestPriceForProduct = useCallback(
    (productId: string) => {
      const all = getPricesForProduct(productId);
      const withinRadius = all.filter((entry) => entry.shop.distanceKm <= radiusKm);
      if (withinRadius.length > 0) return withinRadius[0];
      return all.length > 0 ? all[0] : null;
    },
    [getPricesForProduct, radiusKm]
  );

  const samplePriceByProductMap = useMemo(() => {
    const map = new Map<string, Partial<Record<SampleShopKey, SampleShopPrice>>>();
    for (const sp of samplePrices) {
      const curr = map.get(sp.productId) || {};
      curr[sp.shopKey] = sp;
      map.set(sp.productId, curr);
    }
    return map;
  }, [samplePrices]);

  const getSampleComparisonForProduct = useCallback(
    (productId: string): SampleComparisonResult | null => {
      const matrix = SAMPLE_PRICE_MATRIX[productId];
      const dbDocs = samplePriceByProductMap.get(productId);
      if (!matrix && !dbDocs) return null;

      let newestMs = 0;
      let hasPendingEdit = false;

      const rawEntries = SAMPLE_SHOPS.map((shop) => {
        const dbDoc = dbDocs?.[shop.key];
        const fallbackPrice = matrix ? matrix[shop.key] : 0;
        const price = dbDoc ? dbDoc.price : fallbackPrice;
        const ms = toMillis(dbDoc?.updatedAt);
        if (ms > newestMs) newestMs = ms;
        if (dbDoc?.approvalStatus === 'pending') hasPendingEdit = true;
        return {
          key: shop.key,
          shopName: shop.name,
          price,
          approvalStatus: dbDoc?.approvalStatus || ('approved' as const),
          pendingPrice: dbDoc?.pendingPrice,
          updatedAtLabel: ms > 0 ? formatTimestamp(dbDoc?.updatedAt) : SAMPLE_DATA_LAST_UPDATED,
        };
      });

      const validPrices = rawEntries.map((e) => e.price).filter((p) => p > 0);
      if (validPrices.length === 0) return null;

      const minPrice = Math.min(...validPrices);
      const maxPrice = Math.max(...validPrices);
      const cheapestEntry = rawEntries.find((e) => e.price === minPrice) || rawEntries[0];

      const pricesByShop: SampleShopEntry[] = rawEntries.map((entry) => ({
        ...entry,
        isCheapest: entry.price === minPrice,
      }));

      const quickart = pricesByShop.find((e) => e.key === 'quickart')?.price ?? minPrice;
      const freshmart = pricesByShop.find((e) => e.key === 'freshmart')?.price ?? minPrice;
      const dailymart = pricesByShop.find((e) => e.key === 'dailymart')?.price ?? minPrice;

      return {
        quickart,
        freshmart,
        dailymart,
        pricesByShop,
        cheapestKey: cheapestEntry.key,
        cheapestShopName: cheapestEntry.shopName,
        cheapestPrice: minPrice,
        highestPrice: maxPrice,
        savingsAmount: Math.round((maxPrice - minPrice) * 100) / 100,
        lastUpdated:
          newestMs > 0 ? formatTimestamp(new Date(newestMs)) : SAMPLE_DATA_LAST_UPDATED,
        hasPendingEdit,
      };
    },
    [samplePriceByProductMap]
  );

  const addToShoppingList = useCallback(
    async (product: Product, qty = 1) => {
      const existing = listItems.find((i) => i.productId === product.id);
      const nextQty = existing ? existing.quantity + qty : qty;

      if (firebaseUser && firebaseUser.emailVerified) {
        const activeList =
          shoppingList || (await fetchOrCreateShoppingList(firebaseUser.uid));
        if (!shoppingList) {
          setShoppingList(activeList);
        }
        await upsertShoppingListItem(
          activeList.id,
          firebaseUser.uid,
          product,
          nextQty,
          existing,
          qty
        );
        const refreshed = await fetchShoppingListItems(activeList.id, firebaseUser.uid);
        setListItems(refreshed);
      } else {
        setListItems((prev) => {
          if (existing) {
            return prev.map((i) =>
              i.productId === product.id ? { ...i, quantity: nextQty } : i
            );
          }
          return [
            ...prev,
            {
              id: `guest_${product.id}`,
              listId: 'guest_list',
              ownerUid: 'guest',
              productId: product.id,
              productName: product.name,
              unit: product.unit,
              quantity: nextQty,
            },
          ];
        });
      }
    },
    [firebaseUser, listItems, shoppingList]
  );

  const updateListItemQuantity = useCallback(
    async (item: ShoppingListItem, qty: number) => {
      const clamped = Math.max(0.5, Math.min(500, qty));
      if (firebaseUser && firebaseUser.emailVerified) {
        const activeList =
          shoppingList || (await fetchOrCreateShoppingList(firebaseUser.uid));
        if (!shoppingList) {
          setShoppingList(activeList);
        }
        const prod = products.find((p) => p.id === item.productId) || {
          id: item.productId,
          name: item.productName,
          categoryId: '',
          categoryName: '',
          unit: item.unit,
          imageUrl: '',
          isPopular: false,
          isActive: true,
        };
        await upsertShoppingListItem(activeList.id, firebaseUser.uid, prod, clamped, item);
        const refreshed = await fetchShoppingListItems(activeList.id, firebaseUser.uid);
        setListItems(refreshed);
      } else {
        setListItems((prev) =>
          prev.map((i) => (i.id === item.id ? { ...i, quantity: clamped } : i))
        );
      }
    },
    [firebaseUser, products, shoppingList]
  );

  const removeListItem = useCallback(
    async (itemId: string) => {
      if (firebaseUser && firebaseUser.emailVerified && shoppingList && !itemId.startsWith('guest_')) {
        await removeShoppingListItem(shoppingList.id, itemId);
        const refreshed = await fetchShoppingListItems(shoppingList.id, firebaseUser.uid);
        setListItems(refreshed);
      } else {
        setListItems((prev) => prev.filter((i) => i.id !== itemId));
      }
    },
    [firebaseUser, shoppingList]
  );

  const renameShoppingList = useCallback(
    async (name: string) => {
      if (!shoppingList) return;
      await updateShoppingListName(shoppingList, name);
      setShoppingList((prev) => (prev ? { ...prev, name } : prev));
    },
    [shoppingList]
  );

  return (
    <CatalogContext.Provider
      value={{
        categories,
        products,
        approvedShops,
        approvedPrices,
        samplePrices,
        nearbyShops,
        nearestThreeShops,
        customerLocation,
        radiusKm,
        setRadiusKm,
        setCustomerLocation,
        detectBrowserLocation,
        locationDetecting,
        locationError,
        catalogLoading,
        catalogError,
        reloadCatalog,
        getLowestPriceForProduct,
        getPricesForProduct,
        getSampleComparisonForProduct,
        shoppingList,
        listItems,
        listLoading,
        addToShoppingList,
        updateListItemQuantity,
        removeListItem,
        renameShoppingList,
      }}
    >
      {children}
    </CatalogContext.Provider>
  );
}

export function useCatalog() {
  const ctx = useContext(CatalogContext);
  if (!ctx) {
    throw new Error('useCatalog must be used inside CatalogProvider');
  }
  return ctx;
}

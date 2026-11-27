import { useCallback, useEffect, useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  AlertCircle,
  CheckCircle2,
  Clock,
  ImagePlus,
  LogOut,
  MapPin,
  Plus,
  ShieldCheck,
  Store,
  Trash2,
} from 'lucide-react';
import {
  CHENNAI_AREAS,
  CHENNAI_DEFAULT_CENTER,
  formatINR,
  formatTimestamp,
  getSuggestedChennaiPrice,
  SAMPLE_SHOPS,
  toMillis,
} from '../data/initialCatalog';
import { useAuth } from '../context/AuthContext';
import { useCatalog } from '../context/CatalogContext';
import {
  bulkUpsertShopPrices,
  createShop,
  deleteShopPrice,
  fetchOwnerPrices,
  fetchOwnerShops,
  submitShopPrice,
  updateOwnerShopPrice,
  updateShopDetails,
  uploadImageFile,
  upsertSamplePriceEdit,
} from '../lib/firestoreService';
import type { Product, SampleShopKey, Shop, ShopPrice } from '../types/domain';
import { ChennaiMap } from '../components/ChennaiMap';
import { EmailVerificationBanner } from './AuthPages';

export function ShopOwnerDashboardPage() {
  const navigate = useNavigate();
  const { firebaseUser, profile, isAdmin, authLoading, needsVerification, logout } = useAuth();
  const { products, getSampleComparisonForProduct, reloadCatalog } = useCatalog();

  const [shops, setShops] = useState<Shop[]>([]);
  const [selectedShopId, setSelectedShopId] = useState<string>('new');
  const selectedShopIdRef = useRef<string>('new');
  const [prices, setPrices] = useState<ShopPrice[]>([]);
  const [priceFilterMode, setPriceFilterMode] = useState<'selected' | 'all'>('selected');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  // Shop creation / edit form fields
  const [ownerName, setOwnerName] = useState('');
  const [shopName, setShopName] = useState('');
  const [businessPhone, setBusinessPhone] = useState('');
  const [address, setAddress] = useState('');
  const [area, setArea] = useState(CHENNAI_AREAS[0].name);
  const [lat, setLat] = useState(CHENNAI_DEFAULT_CENTER.lat);
  const [lng, setLng] = useState(CHENNAI_DEFAULT_CENTER.lng);
  const [photoUrl, setPhotoUrl] = useState('');
  const [uploadingPhoto, setUploadingPhoto] = useState(false);
  const [savingShop, setSavingShop] = useState(false);

  // Price submission form
  const [priceEntryMode, setPriceEntryMode] = useState<'single' | 'bulk'>('single');
  const [selectedProductId, setSelectedProductId] = useState(products[0]?.id || '');
  const [priceValue, setPriceValue] = useState('');
  const [unitValue, setUnitValue] = useState(products[0]?.unit || 'kg');
  const [validDays, setValidDays] = useState('7');
  const [priceImageUrl, setPriceImageUrl] = useState('');
  const [uploadingPricePhoto, setUploadingPricePhoto] = useState(false);
  const [submittingPrice, setSubmittingPrice] = useState(false);
  const [bulkPriceInputs, setBulkPriceInputs] = useState<Record<string, string>>({});
  const [bulkSaving, setBulkSaving] = useState(false);

  // Inline price edit
  const [editingPriceId, setEditingPriceId] = useState<string | null>(null);
  const [editPriceInput, setEditPriceInput] = useState('');

  // Independent Sample 3-Shop Price Editor
  const [activeSampleShopKey, setActiveSampleShopKey] = useState<SampleShopKey>('quickart');
  const [samplePriceEdits, setSamplePriceEdits] = useState<Record<string, string>>({});
  const [savingSampleProdId, setSavingSampleProdId] = useState<string | null>(null);

  const selectedShop =
    selectedShopId === 'new' ? null : shops.find((s) => s.id === selectedShopId) || null;

  const populateFormFromShop = useCallback(
    (target: Shop | null, fallbackList: Shop[]) => {
      if (target) {
        setOwnerName(target.ownerName);
        setShopName(target.shopName);
        setBusinessPhone(target.businessPhone);
        setAddress(target.address);
        setArea(target.area);
        setLat(target.lat);
        setLng(target.lng);
        setPhotoUrl(target.photoUrl);
      } else {
        const first = fallbackList[0];
        setOwnerName(first?.ownerName || profile?.fullName || firebaseUser?.displayName || '');
        setShopName('');
        setBusinessPhone(first?.businessPhone || profile?.phone || '');
        setAddress('');
        setArea(CHENNAI_AREAS[0].name);
        setLat(CHENNAI_DEFAULT_CENTER.lat);
        setLng(CHENNAI_DEFAULT_CENTER.lng);
        setPhotoUrl('');
      }
    },
    [firebaseUser?.displayName, profile?.fullName, profile?.phone]
  );

  const loadOwnerData = useCallback(
    async (preferredShopId?: string) => {
      if (!firebaseUser || !firebaseUser.emailVerified) return;
      setLoading(true);
      try {
        const [ownerShops, ownerPrices] = await Promise.all([
          fetchOwnerShops(firebaseUser.uid),
          fetchOwnerPrices(firebaseUser.uid),
        ]);
        const sortedShops = [...ownerShops].sort(
          (a, b) => toMillis(a.createdAt) - toMillis(b.createdAt)
        );
        setShops(sortedShops);
        setPrices(ownerPrices);

        const targetId = preferredShopId ?? selectedShopIdRef.current;
        let nextId = 'new';
        if (targetId === 'new') {
          nextId = preferredShopId === 'new' ? 'new' : sortedShops[0]?.id || 'new';
        } else if (sortedShops.some((s) => s.id === targetId)) {
          nextId = targetId;
        } else {
          nextId = sortedShops[0]?.id || 'new';
        }

        selectedShopIdRef.current = nextId;
        setSelectedShopId(nextId);
        const active = nextId === 'new' ? null : sortedShops.find((s) => s.id === nextId) || null;
        populateFormFromShop(active, sortedShops);
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Unable to load shop data.');
      } finally {
        setLoading(false);
      }
    },
    [firebaseUser, populateFormFromShop]
  );

  useEffect(() => {
    loadOwnerData();
  }, [loadOwnerData]);

  useEffect(() => {
    if (!selectedProductId && products.length > 0) {
      setSelectedProductId(products[0].id);
      setUnitValue(products[0].unit);
      return;
    }
    const matched = products.find((p) => p.id === selectedProductId);
    if (matched) setUnitValue(matched.unit);
  }, [selectedProductId, products]);

  useEffect(() => {
    if (!selectedShop || products.length === 0) return;
    const shopIdx = Math.max(0, shops.findIndex((s) => s.id === selectedShop.id));
    const existingForShop = new Map(
      prices.filter((p) => p.shopId === selectedShop.id).map((p) => [p.productId, p])
    );
    const next: Record<string, string> = {};
    for (const prod of products) {
      const existing = existingForShop.get(prod.id);
      next[prod.id] = existing
        ? String(existing.price)
        : String(getSuggestedChennaiPrice(prod, shopIdx));
    }
    setBulkPriceInputs(next);
  }, [selectedShop, shops, products, prices]);

  const handleSelectShop = (id: string) => {
    setError(null);
    setNotice(null);
    setPriceValue('');
    setPriceImageUrl('');
    selectedShopIdRef.current = id;
    setSelectedShopId(id);
    const target = id === 'new' ? null : shops.find((s) => s.id === id) || null;
    populateFormFromShop(target, shops);
  };

  if (authLoading || loading) {
    return (
      <div className="max-w-7xl mx-auto px-4 py-14">
        <div className="h-44 rounded-2xl bg-slate-100 animate-pulse" />
      </div>
    );
  }

  if (!firebaseUser) {
    return (
      <div className="min-h-[75vh] bg-theme-sunrise py-16 px-4">
        <div className="max-w-md mx-auto bg-white border border-orange-200 rounded-2xl p-8 text-center shadow-md">
          <Store className="w-10 h-10 text-orange-500 mx-auto mb-3" />
          <h1 className="text-xl font-bold text-slate-900">Shop Owner Dashboard</h1>
          <p className="text-sm text-slate-600 mt-2">
            Sign in with your Shop Owner account to manage your stores, upload shop images, and submit daily grocery prices.
          </p>
          <div className="mt-5 flex justify-center gap-3">
            <Link
              to="/shop-owner/login"
              className="px-4 py-2.5 rounded-xl bg-orange-500 text-white text-sm font-semibold hover:bg-orange-600"
            >
              Shop Owner Login
            </Link>
            <Link
              to="/shop-owner/register"
              className="px-4 py-2.5 rounded-xl border border-emerald-200 text-slate-800 text-sm font-semibold hover:bg-emerald-50"
            >
              Register Shop
            </Link>
          </div>
        </div>
      </div>
    );
  }

  if (needsVerification) {
    return <EmailVerificationBanner />;
  }

  const handlePhotoUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploadingPhoto(true);
    setError(null);
    setNotice(null);
    try {
      const url = await uploadImageFile(file);
      setPhotoUrl(url);
      if (selectedShop) {
        await updateShopDetails(selectedShop, {
          ownerName: ownerName.trim() || selectedShop.ownerName,
          shopName: shopName.trim() || selectedShop.shopName,
          businessPhone: businessPhone.trim() || selectedShop.businessPhone,
          address: address.trim() || selectedShop.address,
          area: area || selectedShop.area,
          lat,
          lng,
          photoUrl: url,
        });
        setNotice(`Photograph uploaded and saved to ${selectedShop.shopName}.`);
        await loadOwnerData(selectedShop.id);
        await reloadCatalog();
      } else {
        setNotice('Shop photograph uploaded. Click Submit Shop for Approval to save your new shop.');
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Photo upload failed.');
    } finally {
      setUploadingPhoto(false);
    }
  };

  const handleSaveShop = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingShop(true);
    setError(null);
    setNotice(null);
    try {
      if (selectedShop) {
        await updateShopDetails(selectedShop, {
          ownerName,
          shopName,
          businessPhone,
          address,
          area,
          lat,
          lng,
          photoUrl,
        });
        setNotice(`"${shopName}" profile updated successfully.`);
        await loadOwnerData(selectedShop.id);
      } else {
        const created = await createShop({
          ownerUid: firebaseUser.uid,
          ownerName,
          shopName,
          businessPhone,
          address,
          area,
          lat,
          lng,
          photoUrl,
          status: isAdmin ? 'approved' : 'pending',
        });
        setNotice(
          isAdmin
            ? `"${created.shopName}" created and approved. You can now add prices for it on the right.`
            : `"${created.shopName}" submitted for administrator approval. You can also submit its prices on the right.`
        );
        await loadOwnerData(created.id);
      }
      await reloadCatalog();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to save shop details.');
    } finally {
      setSavingShop(false);
    }
  };

  const handlePricePhotoUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploadingPricePhoto(true);
    setError(null);
    try {
      const url = await uploadImageFile(file);
      setPriceImageUrl(url);
      setNotice('Product price photo uploaded. Click Submit Price to attach it.');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Price photo upload failed.');
    } finally {
      setUploadingPricePhoto(false);
    }
  };

  const handleAddPrice = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedShop) return;
    const prod = products.find((p) => p.id === selectedProductId);
    const numPrice = Number(priceValue);
    if (!prod || Number.isNaN(numPrice) || numPrice <= 0) {
      setError('Please enter a valid positive price in ₹.');
      return;
    }
    setSubmittingPrice(true);
    setError(null);
    setNotice(null);
    try {
      await submitShopPrice({
        shop: selectedShop,
        product: prod,
        price: numPrice,
        unit: unitValue,
        validDays: Number(validDays) || 7,
        priceImageUrl,
        status: isAdmin ? 'approved' : 'pending',
      });
      setPriceValue('');
      setPriceImageUrl('');
      setNotice(
        isAdmin
          ? `Published ${prod.name} price (${formatINR(numPrice)} / ${unitValue}) live for ${selectedShop.shopName}.`
          : `Submitted ${prod.name} price (${formatINR(numPrice)} / ${unitValue}) for ${selectedShop.shopName}.`
      );
      await loadOwnerData(selectedShop.id);
      await reloadCatalog();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not submit price.');
    } finally {
      setSubmittingPrice(false);
    }
  };

  const handleUpdateInlinePrice = async (existingPrice: ShopPrice) => {
    const val = Number(editPriceInput);
    if (Number.isNaN(val) || val <= 0) return;
    setError(null);
    try {
      await updateOwnerShopPrice(existingPrice, {
        price: val,
        unit: existingPrice.unit,
        validDays: 7,
      });
      setEditingPriceId(null);
      setNotice(`Price for ${existingPrice.productName} (${existingPrice.shopName}) updated and sent for admin approval.`);
      await loadOwnerData(selectedShopIdRef.current);
      await reloadCatalog();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed updating price.');
    }
  };

  const handleDeletePrice = async (priceId: string) => {
    try {
      await deleteShopPrice(priceId);
      await loadOwnerData(selectedShopIdRef.current);
      await reloadCatalog();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed deleting price.');
    }
  };

  const selectedShopPrices = selectedShop
    ? prices.filter((p) => p.shopId === selectedShop.id)
    : [];
  const displayedPrices =
    priceFilterMode === 'selected' && selectedShop ? selectedShopPrices : prices;
  const selectedShopIdx = selectedShop
    ? Math.max(0, shops.findIndex((s) => s.id === selectedShop.id))
    : 0;
  const unpricedCountForShop = selectedShop
    ? products.filter((prod) => !selectedShopPrices.some((p) => p.productId === prod.id)).length
    : 0;

  const handleAutoAddAllMissingPrices = async () => {
    if (!selectedShop || products.length === 0) return;
    setBulkSaving(true);
    setError(null);
    setNotice(null);
    try {
      const existingIds = new Set(selectedShopPrices.map((p) => p.productId));
      const targetProducts =
        unpricedCountForShop > 0
          ? products.filter((prod) => !existingIds.has(prod.id))
          : products;

      const items = targetProducts.map((prod) => ({
        product: prod,
        price: Number(bulkPriceInputs[prod.id]) || getSuggestedChennaiPrice(prod, selectedShopIdx),
        unit: prod.unit,
      }));

      const { created, updated } = await bulkUpsertShopPrices({
        shop: selectedShop,
        items,
        validDays: Number(validDays) || 7,
        status: isAdmin ? 'approved' : 'pending',
        existingPrices: selectedShopPrices,
        isAdminActor: isAdmin,
      });

      setNotice(
        isAdmin
          ? `Published ${created + updated} Chennai product price(s) live for ${selectedShop.shopName}.`
          : `Submitted ${created + updated} product price(s) for ${selectedShop.shopName} (pending admin approval).`
      );
      await loadOwnerData(selectedShop.id);
      await reloadCatalog();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Bulk price submission failed.');
    } finally {
      setBulkSaving(false);
    }
  };

  const handleSaveBulkSheet = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedShop || products.length === 0) return;
    setBulkSaving(true);
    setError(null);
    setNotice(null);
    try {
      const items = products
        .map((prod) => ({
          product: prod,
          price: Number(bulkPriceInputs[prod.id]),
          unit: prod.unit,
        }))
        .filter((item) => !Number.isNaN(item.price) && item.price > 0);

      if (items.length === 0) {
        setError('Please enter at least one valid positive price.');
        setBulkSaving(false);
        return;
      }

      const { created, updated } = await bulkUpsertShopPrices({
        shop: selectedShop,
        items,
        validDays: Number(validDays) || 7,
        status: isAdmin ? 'approved' : 'pending',
        existingPrices: selectedShopPrices,
        isAdminActor: isAdmin,
      });

      setNotice(
        isAdmin
          ? `Saved & published ${created + updated} product prices for ${selectedShop.shopName}.`
          : `Saved ${created + updated} product prices for ${selectedShop.shopName} (sent for admin approval).`
      );
      await loadOwnerData(selectedShop.id);
      await reloadCatalog();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed saving bulk price sheet.');
    } finally {
      setBulkSaving(false);
    }
  };

  return (
    <div className="bg-theme-sunrise min-h-[85vh]">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 py-10 space-y-6">
        <div className="bg-gradient-to-r from-orange-500 via-amber-500 to-orange-600 border-b-4 border-emerald-500 rounded-2xl p-6 text-white shadow-md flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h1 className="font-display text-3xl font-extrabold">
              Shop Owner Dashboard
            </h1>
            <p className="text-sm text-amber-50 mt-1">
              Manage one or multiple Chennai stores, upload storefront images for each shop, and publish verified grocery prices.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2 self-start">
            {isAdmin && (
              <Link
                to="/admin"
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-emerald-600 text-white text-xs font-semibold hover:bg-emerald-700"
              >
                <ShieldCheck className="w-4 h-4" />
                <span>Admin Approvals</span>
              </Link>
            )}
            <button
              type="button"
              onClick={() => logout().then(() => navigate('/'))}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-white text-slate-800 text-xs font-semibold hover:bg-amber-50 cursor-pointer"
            >
              <LogOut className="w-4 h-4" />
              <span>Sign Out</span>
            </button>
          </div>
        </div>

      {/* Multi-Shop Selector Bar */}
      <div className="bg-white border border-slate-200 rounded-2xl p-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-3">
          <div>
            <h2 className="text-sm font-bold text-slate-900">
              Your Registered Shops ({shops.length})
            </h2>
            <p className="text-xs text-slate-500">
              Select a shop to upload its image and add prices, or register a 2nd shop.
            </p>
          </div>
          <button
            type="button"
            onClick={() => handleSelectShop('new')}
            className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-semibold transition-colors cursor-pointer self-start ${
              selectedShopId === 'new'
                ? 'bg-orange-500 text-white'
                : 'border border-orange-300 bg-orange-50 text-orange-700 hover:bg-orange-100'
            }`}
          >
            <Plus className="w-4 h-4" />
            <span>{shops.length === 0 ? 'Register First Shop' : `Add Shop #${shops.length + 1}`}</span>
          </button>
        </div>

        {shops.length > 0 && (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
            {shops.map((s, idx) => {
              const isSelected = selectedShopId === s.id;
              return (
                <button
                  key={s.id}
                  type="button"
                  onClick={() => handleSelectShop(s.id)}
                  className={`flex items-center gap-3 p-3 rounded-xl border text-left transition-colors cursor-pointer ${
                    isSelected
                      ? 'border-green-600 bg-green-50/70'
                      : 'border-slate-200 bg-white hover:bg-slate-50'
                  }`}
                >
                  {s.photoUrl ? (
                    <img
                      src={s.photoUrl}
                      alt={s.shopName}
                      referrerPolicy="no-referrer"
                      className="w-12 h-12 rounded-lg object-cover border border-slate-200 shrink-0"
                    />
                  ) : (
                    <div className="w-12 h-12 rounded-lg bg-slate-100 border border-slate-200 flex items-center justify-center text-slate-400 shrink-0">
                      <Store className="w-5 h-5" />
                    </div>
                  )}
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-1.5 text-[11px] font-semibold">
                      <span className="text-slate-500">Shop {idx + 1}</span>
                      <span aria-hidden="true" className="text-slate-300">·</span>
                      <span
                        className={
                          s.status === 'approved'
                            ? 'text-green-700'
                            : s.status === 'rejected'
                              ? 'text-red-700'
                              : 'text-orange-600'
                        }
                      >
                        {s.status === 'approved'
                          ? 'Approved'
                          : s.status === 'rejected'
                            ? 'Rejected'
                            : 'Pending'}
                      </span>
                    </div>
                    <p className="text-sm font-bold text-slate-900 truncate">{s.shopName}</p>
                    <p className="text-xs text-slate-500 truncate">{s.area}, Chennai</p>
                  </div>
                </button>
              );
            })}
          </div>
        )}
      </div>

      {/* Approval Status Banner for Selected Shop */}
      {selectedShop && (
        <div
          className={`rounded-2xl border p-4 flex items-start gap-3 ${
            selectedShop.status === 'approved'
              ? 'bg-green-50 border-green-200 text-green-900'
              : selectedShop.status === 'rejected'
                ? 'bg-red-50 border-red-200 text-red-900'
                : 'bg-yellow-50 border-yellow-300 text-slate-900'
          }`}
        >
          {selectedShop.status === 'approved' ? (
            <CheckCircle2 className="w-5 h-5 text-green-600 shrink-0 mt-0.5" />
          ) : selectedShop.status === 'rejected' ? (
            <AlertCircle className="w-5 h-5 text-red-600 shrink-0 mt-0.5" />
          ) : (
            <Clock className="w-5 h-5 text-orange-600 shrink-0 mt-0.5" />
          )}
          <div>
            <p className="text-sm font-bold">
              {selectedShop.shopName} —{' '}
              {selectedShop.status === 'approved'
                ? 'Approved & Visible to Chennai Customers'
                : selectedShop.status === 'rejected'
                  ? 'Rejected by Administrator'
                  : 'Pending Admin Approval'}
            </p>
            <p className="text-xs mt-0.5 opacity-90">
              {selectedShop.status === 'approved'
                ? 'This shop appears on Nearby Shops and its approved prices appear in customer comparisons.'
                : selectedShop.status === 'rejected'
                  ? selectedShop.rejectionReason || 'Please update your shop details and contact support.'
                  : 'An administrator will review and approve this shop profile shortly. You can still upload its image and add prices now.'}
            </p>
          </div>
        </div>
      )}

      {error && (
        <div className="bg-red-50 border border-red-200 rounded-xl px-4 py-3 text-xs text-red-700 flex items-center gap-2">
          <AlertCircle className="w-4 h-4 shrink-0" />
          <span>{error}</span>
        </div>
      )}
      {notice && (
        <div className="bg-green-50 border border-green-200 rounded-xl px-4 py-3 text-xs text-green-800 flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 shrink-0" />
          <span>{notice}</span>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        {/* Left Column: Shop Profile Management */}
        <form
          onSubmit={handleSaveShop}
          className="lg:col-span-5 bg-white border border-slate-200 rounded-2xl p-6 space-y-4"
        >
          <div className="flex items-center justify-between gap-2">
            <h2 className="text-lg font-bold text-slate-900">
              {selectedShop
                ? `Edit Shop: ${selectedShop.shopName}`
                : shops.length === 0
                  ? 'Register Your First Shop'
                  : `Add New Shop (#${shops.length + 1})`}
            </h2>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Owner Name</label>
            <input
              type="text"
              required
              value={ownerName}
              onChange={(e) => setOwnerName(e.target.value)}
              placeholder="Muruganandam S."
              className="w-full px-3.5 py-2 rounded-xl border border-slate-200 text-sm"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Shop Name</label>
            <input
              type="text"
              required
              value={shopName}
              onChange={(e) => setShopName(e.target.value)}
              placeholder="e.g. Sri Murugan Supermarket"
              className="w-full px-3.5 py-2 rounded-xl border border-slate-200 text-sm"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Business Phone
              </label>
              <input
                type="tel"
                required
                value={businessPhone}
                onChange={(e) => setBusinessPhone(e.target.value)}
                placeholder="+91 98400 12345"
                className="w-full px-3.5 py-2 rounded-xl border border-slate-200 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Chennai Area
              </label>
              <select
                value={area}
                onChange={(e) => {
                  const name = e.target.value;
                  setArea(name);
                  const found = CHENNAI_AREAS.find((a) => a.name === name);
                  if (found) {
                    setLat(found.lat);
                    setLng(found.lng);
                  }
                }}
                className="w-full px-3.5 py-2 rounded-xl border border-slate-200 text-sm bg-white"
              >
                {CHENNAI_AREAS.map((a) => (
                  <option key={a.name} value={a.name}>
                    {a.name}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Full Shop Address
            </label>
            <textarea
              required
              rows={2}
              value={address}
              onChange={(e) => setAddress(e.target.value)}
              placeholder="Door No, Street Name, Landmark, Chennai - Pincode"
              className="w-full px-3.5 py-2 rounded-xl border border-slate-200 text-sm"
            />
          </div>

          <div>
            <div className="flex items-center justify-between mb-1">
              <label className="text-xs font-semibold text-slate-700 flex items-center gap-1">
                <MapPin className="w-3.5 h-3.5 text-orange-500" />
                <span>Shop Map Coordinates (click map)</span>
              </label>
              <span className="font-mono-num text-xs text-slate-500">
                {lat.toFixed(4)}, {lng.toFixed(4)}
              </span>
            </div>
            <ChennaiMap
              centerLat={lat}
              centerLng={lng}
              pickMode
              pickedLat={lat}
              pickedLng={lng}
              onPickLocation={(newLat, newLng) => {
                setLat(newLat);
                setLng(newLng);
              }}
              heightClass="h-48"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1.5">
              Shop Photograph {selectedShop ? `(${selectedShop.shopName})` : ''}
            </label>
            <div className="flex items-center gap-3">
              <label className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl border border-slate-200 bg-slate-50 hover:bg-slate-100 text-xs font-semibold text-slate-800 cursor-pointer">
                <ImagePlus className="w-4 h-4 text-green-600" />
                <span>
                  {uploadingPhoto ? 'Uploading...' : photoUrl ? 'Change Photo' : 'Upload Photo'}
                </span>
                <input
                  type="file"
                  accept="image/jpeg,image/png,image/webp"
                  onChange={handlePhotoUpload}
                  className="hidden"
                />
              </label>
              {photoUrl && (
                <img
                  src={photoUrl}
                  alt="Shop storefront"
                  referrerPolicy="no-referrer"
                  className="w-20 h-14 object-cover rounded-lg border border-slate-200"
                />
              )}
            </div>
          </div>

          <button
            type="submit"
            disabled={savingShop}
            className="w-full py-2.5 px-4 rounded-xl bg-green-600 text-white text-sm font-semibold hover:bg-green-700 disabled:opacity-60 cursor-pointer"
          >
            {savingShop
              ? 'Saving...'
              : selectedShop
                ? 'Save Shop Profile'
                : isAdmin
                  ? 'Create & Approve Shop'
                  : 'Submit Shop for Approval'}
          </button>
        </form>

        {/* Right Column: Submit & Manage Prices */}
        <div className="lg:col-span-7 space-y-6">
          <div className="bg-white border border-slate-200 rounded-2xl p-6">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 mb-3">
              <div className="flex items-center gap-2.5">
                {selectedShop?.photoUrl && (
                  <img
                    src={selectedShop.photoUrl}
                    alt={selectedShop.shopName}
                    referrerPolicy="no-referrer"
                    className="w-8 h-8 rounded-lg object-cover border border-slate-200"
                  />
                )}
                <h2 className="text-lg font-bold text-slate-900">Submit Product Prices</h2>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                {selectedShop && shops.length > 1 && (
                  <select
                    aria-label="Target shop for price"
                    value={selectedShop.id}
                    onChange={(e) => handleSelectShop(e.target.value)}
                    className="px-3 py-1.5 rounded-lg border border-slate-200 text-xs font-semibold text-slate-800 bg-green-50/50"
                  >
                    {shops.map((s, idx) => (
                      <option key={s.id} value={s.id}>
                        Shop {idx + 1}: {s.shopName}
                      </option>
                    ))}
                  </select>
                )}
                {selectedShop && (
                  <div className="inline-flex p-0.5 bg-slate-100 rounded-lg text-xs font-semibold">
                    <button
                      type="button"
                      onClick={() => setPriceEntryMode('single')}
                      className={`px-2.5 py-1 rounded-md cursor-pointer ${
                        priceEntryMode === 'single'
                          ? 'bg-white text-slate-900 shadow-xs'
                          : 'text-slate-600'
                      }`}
                    >
                      Single Item
                    </button>
                    <button
                      type="button"
                      onClick={() => setPriceEntryMode('bulk')}
                      className={`px-2.5 py-1 rounded-md cursor-pointer ${
                        priceEntryMode === 'bulk'
                          ? 'bg-white text-slate-900 shadow-xs'
                          : 'text-slate-600'
                      }`}
                    >
                      All Products ({products.length})
                    </button>
                  </div>
                )}
              </div>
            </div>

            {selectedShop && (
              <div className="mb-4 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 bg-green-50/60 border border-green-200 rounded-xl px-3.5 py-2.5">
                <p className="text-xs text-slate-700">
                  {unpricedCountForShop > 0
                    ? `${unpricedCountForShop} of ${products.length} products still need a price for ${selectedShop.shopName}.`
                    : `All ${products.length} products already have prices for ${selectedShop.shopName}.`}
                </p>
                <button
                  type="button"
                  disabled={bulkSaving}
                  onClick={handleAutoAddAllMissingPrices}
                  className="inline-flex items-center justify-center gap-1.5 px-3.5 py-1.5 rounded-lg bg-green-600 text-white text-xs font-semibold hover:bg-green-700 disabled:opacity-60 whitespace-nowrap cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>
                    {bulkSaving
                      ? 'Saving Prices...'
                      : unpricedCountForShop > 0
                        ? `Add Chennai Prices to All ${unpricedCountForShop} Missing Products`
                        : 'Refresh All Product Prices'}
                  </span>
                </button>
              </div>
            )}

            {!selectedShop ? (
              <p className="text-sm text-slate-600 bg-green-50/50 border border-slate-200 rounded-xl p-4">
                Please save this new shop on the left (or click one of your existing shops above) before submitting product prices.
              </p>
            ) : priceEntryMode === 'bulk' ? (
              <form onSubmit={handleSaveBulkSheet} className="space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                  <span className="text-slate-500">
                    Pre-filled with Chennai retail estimates for {selectedShop.shopName}. Adjust any price below:
                  </span>
                  <button
                    type="button"
                    onClick={() => {
                      const resetMap: Record<string, string> = {};
                      for (const prod of products) {
                        resetMap[prod.id] = String(getSuggestedChennaiPrice(prod, selectedShopIdx));
                      }
                      setBulkPriceInputs(resetMap);
                    }}
                    className="text-green-700 font-semibold hover:underline cursor-pointer"
                  >
                    Reset to Chennai Estimates
                  </button>
                </div>

                <div className="max-h-96 overflow-y-auto border border-slate-200 rounded-xl divide-y divide-slate-100">
                  {products.map((prod) => (
                    <div
                      key={prod.id}
                      className="flex items-center justify-between gap-3 px-3.5 py-2.5 bg-white"
                    >
                      <div className="flex items-center gap-2.5 min-w-0">
                        {prod.imageUrl && (
                          <img
                            src={prod.imageUrl}
                            alt={prod.name}
                            referrerPolicy="no-referrer"
                            className="w-9 h-9 rounded-lg object-cover border border-slate-200 shrink-0"
                          />
                        )}
                        <div className="min-w-0">
                          <p className="text-sm font-semibold text-slate-900 truncate">{prod.name}</p>
                          <p className="text-[11px] text-slate-500">
                            {prod.categoryName} · per {prod.unit}
                          </p>
                        </div>
                      </div>
                      <div className="flex items-center gap-1.5 shrink-0">
                        <span className="text-xs font-semibold text-slate-500">₹</span>
                        <input
                          type="number"
                          min="1"
                          max="100000"
                          step="0.5"
                          aria-label={`Price for ${prod.name}`}
                          value={bulkPriceInputs[prod.id] ?? ''}
                          onChange={(e) =>
                            setBulkPriceInputs((prev) => ({
                              ...prev,
                              [prod.id]: e.target.value,
                            }))
                          }
                          className="w-24 px-2.5 py-1.5 rounded-lg border border-slate-200 text-sm font-mono-num text-right"
                        />
                        <span className="text-xs text-slate-500 w-10">/ {prod.unit}</span>
                      </div>
                    </div>
                  ))}
                </div>

                <div className="flex items-center justify-between gap-3">
                  <div className="flex items-center gap-2 text-xs text-slate-600">
                    <span>Valid for:</span>
                    <select
                      value={validDays}
                      onChange={(e) => setValidDays(e.target.value)}
                      className="px-2.5 py-1.5 rounded-lg border border-slate-200 bg-white text-xs font-semibold"
                    >
                      <option value="3">3 days</option>
                      <option value="7">7 days</option>
                      <option value="14">14 days</option>
                      <option value="30">30 days</option>
                    </select>
                  </div>
                  <button
                    type="submit"
                    disabled={bulkSaving}
                    className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-orange-500 text-white text-sm font-semibold hover:bg-orange-600 disabled:opacity-60 cursor-pointer"
                  >
                    <Plus className="w-4 h-4" />
                    <span>
                      {bulkSaving
                        ? 'Saving All...'
                        : `Save All ${products.length} Prices for ${selectedShop.shopName}`}
                    </span>
                  </button>
                </div>
              </form>
            ) : (
              <form onSubmit={handleAddPrice} className="grid grid-cols-1 sm:grid-cols-12 gap-3 items-end">
                <div className="sm:col-span-4">
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Product</label>
                  <select
                    value={selectedProductId}
                    onChange={(e) => setSelectedProductId(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm bg-white"
                  >
                    {products.map((p) => (
                      <option key={p.id} value={p.id}>
                        {p.name}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="sm:col-span-3">
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Price (₹)
                  </label>
                  <input
                    type="number"
                    min="1"
                    max="100000"
                    step="0.5"
                    required
                    value={priceValue}
                    onChange={(e) => setPriceValue(e.target.value)}
                    placeholder={`e.g. ${getSuggestedChennaiPrice(products.find((p) => p.id === selectedProductId) || products[0] || ({ id: '', name: '', categoryId: '', categoryName: '', unit: 'kg', imageUrl: '', isPopular: false, isActive: true } as any), selectedShopIdx)}`}
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm font-mono-num"
                  />
                </div>

                <div className="sm:col-span-2">
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Unit</label>
                  <input
                    type="text"
                    required
                    value={unitValue}
                    onChange={(e) => setUnitValue(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm"
                  />
                </div>

                <div className="sm:col-span-3">
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Valid For
                  </label>
                  <select
                    value={validDays}
                    onChange={(e) => setValidDays(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm bg-white"
                  >
                    <option value="3">3 days</option>
                    <option value="7">7 days</option>
                    <option value="14">14 days</option>
                    <option value="30">30 days</option>
                  </select>
                </div>

                <div className="sm:col-span-12 flex flex-wrap items-center justify-between gap-3 pt-1">
                  <div className="flex items-center gap-3">
                    <label className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl border border-slate-200 bg-slate-50 hover:bg-slate-100 text-xs font-semibold text-slate-800 cursor-pointer">
                      <ImagePlus className="w-4 h-4 text-green-600" />
                      <span>
                        {uploadingPricePhoto
                          ? 'Uploading...'
                          : priceImageUrl
                            ? 'Change Price Photo'
                            : 'Attach Product / Price Photo'}
                      </span>
                      <input
                        type="file"
                        accept="image/jpeg,image/png,image/webp"
                        onChange={handlePricePhotoUpload}
                        className="hidden"
                      />
                    </label>
                    {priceImageUrl && (
                      <div className="flex items-center gap-2">
                        <img
                          src={priceImageUrl}
                          alt="Submitted price item"
                          referrerPolicy="no-referrer"
                          className="w-12 h-10 object-cover rounded-lg border border-slate-200"
                        />
                        <button
                          type="button"
                          onClick={() => setPriceImageUrl('')}
                          className="text-xs text-slate-500 hover:text-red-600 cursor-pointer"
                        >
                          Remove
                        </button>
                      </div>
                    )}
                  </div>

                  <button
                    type="submit"
                    disabled={submittingPrice || uploadingPricePhoto}
                    className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-orange-500 text-white text-sm font-semibold hover:bg-orange-600 disabled:opacity-60 cursor-pointer"
                  >
                    <Plus className="w-4 h-4" />
                    <span>
                      {submittingPrice
                        ? 'Submitting...'
                        : `Submit Price for ${selectedShop.shopName}`}
                    </span>
                  </button>
                </div>
              </form>
            )}
          </div>

          {/* Submitted Prices Table */}
          <div className="bg-white border border-slate-200 rounded-2xl p-6">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-4">
              <h2 className="text-lg font-bold text-slate-900">
                Your Submitted Prices ({displayedPrices.length})
              </h2>

              {shops.length > 1 && selectedShop && (
                <div className="inline-flex p-1 bg-slate-100 rounded-xl text-xs font-semibold self-start">
                  <button
                    type="button"
                    onClick={() => setPriceFilterMode('selected')}
                    className={`px-3 py-1 rounded-lg cursor-pointer ${
                      priceFilterMode === 'selected'
                        ? 'bg-white text-slate-900 shadow-xs'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    {selectedShop.shopName} ({selectedShopPrices.length})
                  </button>
                  <button
                    type="button"
                    onClick={() => setPriceFilterMode('all')}
                    className={`px-3 py-1 rounded-lg cursor-pointer ${
                      priceFilterMode === 'all'
                        ? 'bg-white text-slate-900 shadow-xs'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    All Shops ({prices.length})
                  </button>
                </div>
              )}
            </div>

            {displayedPrices.length === 0 ? (
              <p className="text-sm text-slate-500">
                {selectedShop
                  ? `No prices submitted yet for ${selectedShop.shopName}.`
                  : 'No prices submitted yet.'}
              </p>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse text-sm">
                  <thead>
                    <tr className="border-b border-slate-200 text-xs text-slate-500">
                      <th className="py-2 pr-3 font-semibold">Shop</th>
                      <th className="py-2 pr-3 font-semibold">Product</th>
                      <th className="py-2 pr-3 font-semibold">Image</th>
                      <th className="py-2 pr-3 font-semibold">Price</th>
                      <th className="py-2 pr-3 font-semibold">Status</th>
                      <th className="py-2 pr-3 font-semibold">Expires</th>
                      <th className="py-2 font-semibold text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {displayedPrices.map((p) => (
                      <tr key={p.id}>
                        <td className="py-3 pr-3 text-xs font-medium text-slate-600">{p.shopName}</td>
                        <td className="py-3 pr-3 font-semibold text-slate-900">{p.productName}</td>
                        <td className="py-3 pr-3">
                          {p.priceImageUrl ? (
                            <img
                              src={p.priceImageUrl}
                              alt={`${p.productName} at ${p.shopName}`}
                              referrerPolicy="no-referrer"
                              className="w-10 h-10 rounded-lg object-cover border border-slate-200"
                            />
                          ) : (
                            <span className="text-xs text-slate-400">—</span>
                          )}
                        </td>
                        <td className="py-3 pr-3 font-mono-num">
                          {editingPriceId === p.id ? (
                            <div className="flex items-center gap-1.5">
                              <input
                                type="number"
                                min="1"
                                step="0.5"
                                value={editPriceInput}
                                onChange={(e) => setEditPriceInput(e.target.value)}
                                className="w-20 px-2 py-1 rounded border border-slate-300 text-xs"
                              />
                              <button
                                type="button"
                                onClick={() => handleUpdateInlinePrice(p)}
                                className="px-2 py-1 rounded bg-green-600 text-white text-xs font-semibold cursor-pointer"
                              >
                                Save
                              </button>
                            </div>
                          ) : (
                            <span>
                              {formatINR(p.price)} / {p.unit}
                            </span>
                          )}
                        </td>
                        <td className="py-3 pr-3 text-xs font-semibold">
                          <span
                            className={
                              p.status === 'approved'
                                ? 'text-green-700'
                                : p.status === 'rejected'
                                  ? 'text-red-700'
                                  : 'text-orange-600'
                            }
                          >
                            {p.status === 'approved'
                              ? 'Approved'
                              : p.status === 'rejected'
                                ? 'Rejected'
                                : 'Pending'}
                          </span>
                        </td>
                        <td className="py-3 pr-3 text-xs text-slate-500">
                          {formatTimestamp(p.expiresAt)}
                        </td>
                        <td className="py-3 text-right whitespace-nowrap space-x-2">
                          <button
                            type="button"
                            onClick={() => {
                              setEditingPriceId(p.id);
                              setEditPriceInput(String(p.price));
                            }}
                            className="text-xs font-semibold text-green-700 hover:underline cursor-pointer"
                          >
                            Update
                          </button>
                          <button
                            type="button"
                            aria-label={`Delete price for ${p.productName}`}
                            onClick={() => handleDeletePrice(p.id)}
                            className="text-slate-400 hover:text-red-600 inline-flex align-middle cursor-pointer"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Independent Sample 3-Shop Price Editor (Quickart, Freshmart, Dailymart) */}
      <section className="bg-white border border-amber-200 rounded-2xl p-6">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-5">
          <div>
            <div className="flex items-center gap-2 mb-1">
              <span className="px-2 py-0.5 rounded-md bg-amber-100 text-amber-900 text-[10px] font-bold border border-amber-300">
                SAMPLE DATA EDITOR
              </span>
              <h2 className="text-lg font-bold text-slate-900">
                Sample Shop Prices (Quickart · Freshmart · Dailymart)
              </h2>
            </div>
            <p className="text-xs text-slate-600">
              Select a sample shop below to propose updated sample prices independently. Edits are kept separate from your real registered store and require admin approval before going live.
            </p>
          </div>

          <div className="inline-flex p-1 bg-slate-100 rounded-xl self-start">
            {SAMPLE_SHOPS.map((s) => (
              <button
                key={s.key}
                type="button"
                onClick={() => setActiveSampleShopKey(s.key)}
                className={`px-3.5 py-2 rounded-lg text-xs font-bold transition-colors cursor-pointer ${
                  activeSampleShopKey === s.key
                    ? 'bg-orange-500 text-white shadow-xs'
                    : 'text-slate-700 hover:text-slate-900'
                }`}
              >
                {s.name}
              </button>
            ))}
          </div>
        </div>

        <div className="overflow-x-auto max-h-96 overflow-y-auto border border-slate-200 rounded-xl">
          <table className="w-full text-left border-collapse text-sm">
            <thead className="sticky top-0 bg-amber-50 border-b border-slate-200 text-xs text-slate-700">
              <tr>
                <th className="py-2.5 px-4 font-semibold">Product</th>
                <th className="py-2.5 px-3 font-semibold">Current Sample Price</th>
                <th className="py-2.5 px-3 font-semibold">Status</th>
                <th className="py-2.5 px-4 font-semibold text-right">Edit Price (₹)</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {products.map((prod: Product) => {
                const comp = getSampleComparisonForProduct(prod.id);
                const shopEntry = comp?.pricesByShop.find((e) => e.key === activeSampleShopKey);
                const activeShopMeta =
                  SAMPLE_SHOPS.find((s) => s.key === activeSampleShopKey) || SAMPLE_SHOPS[0];
                const editKey = `${activeSampleShopKey}_${prod.id}`;
                const inputVal =
                  samplePriceEdits[editKey] ?? (shopEntry ? String(shopEntry.price) : '');

                return (
                  <tr key={prod.id} className="hover:bg-slate-50/60">
                    <td className="py-2.5 px-4">
                      <div className="flex items-center gap-2.5">
                        {prod.imageUrl && (
                          <img
                            src={prod.imageUrl}
                            alt={prod.name}
                            className="w-10 aspect-[4/3] rounded object-cover border border-slate-200 shrink-0"
                          />
                        )}
                        <div>
                          <p className="font-semibold text-slate-900">{prod.name}</p>
                          <p className="text-[11px] text-slate-500">
                            {prod.categoryName} · {prod.unit}
                          </p>
                        </div>
                      </div>
                    </td>
                    <td className="py-2.5 px-3 font-mono-num font-bold text-slate-900">
                      {shopEntry ? `${formatINR(shopEntry.price)} / ${prod.unit}` : '—'}
                    </td>
                    <td className="py-2.5 px-3 text-xs">
                      {shopEntry?.approvalStatus === 'pending' ? (
                        <span className="font-semibold text-orange-600">
                          Pending Admin Review ({formatINR(shopEntry.pendingPrice || shopEntry.price)})
                        </span>
                      ) : (
                        <span className="text-green-700 font-semibold">Sample Approved</span>
                      )}
                    </td>
                    <td className="py-2.5 px-4 text-right">
                      <div className="inline-flex items-center gap-2">
                        <input
                          type="number"
                          min="1"
                          max="100000"
                          step="0.5"
                          aria-label={`${activeShopMeta.name} price for ${prod.name}`}
                          value={inputVal}
                          onChange={(e) =>
                            setSamplePriceEdits((prev) => ({
                              ...prev,
                              [editKey]: e.target.value,
                            }))
                          }
                          className="w-24 px-2.5 py-1.5 rounded-lg border border-slate-200 font-mono-num text-xs text-right"
                        />
                        <button
                          type="button"
                          disabled={savingSampleProdId === editKey}
                          onClick={async () => {
                            if (!firebaseUser) return;
                            const nextNum = Number(inputVal);
                            if (Number.isNaN(nextNum) || nextNum <= 0) {
                              setError('Please enter a valid positive sample price.');
                              return;
                            }
                            setSavingSampleProdId(editKey);
                            setError(null);
                            setNotice(null);
                            try {
                              await upsertSamplePriceEdit({
                                shopKey: activeShopMeta.key,
                                shopName: activeShopMeta.name,
                                product: prod,
                                basePrice: shopEntry?.price || nextNum,
                                proposedPrice: nextNum,
                                isAdminActor: isAdmin,
                                uid: firebaseUser.uid,
                              });
                              await reloadCatalog();
                              setNotice(
                                isAdmin
                                  ? `Updated ${activeShopMeta.name} sample price for ${prod.name} to ${formatINR(nextNum)}.`
                                  : `Submitted ${activeShopMeta.name} sample price edit for ${prod.name} (${formatINR(nextNum)}) for admin approval.`
                              );
                            } catch (err) {
                              setError(
                                err instanceof Error
                                  ? err.message
                                  : 'Could not submit sample price edit.'
                              );
                            } finally {
                              setSavingSampleProdId(null);
                            }
                          }}
                          className="px-3 py-1.5 rounded-lg bg-green-600 text-white text-xs font-semibold hover:bg-green-700 disabled:opacity-60 cursor-pointer"
                        >
                          {savingSampleProdId === editKey
                            ? 'Saving...'
                            : isAdmin
                              ? 'Update'
                              : 'Submit Edit'}
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </section>
      </div>
    </div>
  );
}

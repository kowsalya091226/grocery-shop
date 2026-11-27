import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  AlertCircle,
  Check,
  ImagePlus,
  LogOut,
  MapPin,
  Plus,
  ShieldAlert,
  ShieldCheck,
  Store,
  Trash2,
  X,
} from 'lucide-react';
import {
  CHENNAI_AREAS,
  CHENNAI_DEFAULT_CENTER,
  formatINR,
  formatTimestamp,
  getSuggestedChennaiPrice,
  INITIAL_PRODUCTS,
  SAMPLE_SHOPS,
} from '../data/initialCatalog';
import { useAuth } from '../context/AuthContext';
import { useCatalog } from '../context/CatalogContext';
import {
  approveAllPendingPricesAdmin,
  approveAllPendingSamplePricesAdmin,
  approveAllPendingShopsAdmin,
  approveSamplePriceAdmin,
  bulkUpsertShopPrices,
  createShop,
  deleteCategoryAdmin,
  deleteProductAdmin,
  fetchAllPricesAdmin,
  fetchAllProfilesAdmin,
  fetchAllShopsAdmin,
  fetchCategories,
  fetchProducts,
  fetchSamplePrices,
  saveCategoryAdmin,
  saveProductAdmin,
  seedAllSamplePricesAdmin,
  seedInitialCatalogIfEmptyAdmin,
  updatePriceStatusAdmin,
  updateShopStatusAdmin,
  uploadImageFile,
  upsertSamplePriceEdit,
} from '../lib/firestoreService';
import type {
  Category,
  Product,
  SampleShopKey,
  SampleShopPrice,
  Shop,
  ShopPrice,
  UserProfile,
} from '../types/domain';
import { ChennaiMap } from '../components/ChennaiMap';

type AdminTab = 'shops' | 'prices' | 'sample_prices' | 'catalog' | 'customers';

export function AdminDashboardPage() {
  const { firebaseUser, isAdmin, authLoading, signInWithGoogle, logout } = useAuth();
  const { getSampleComparisonForProduct, reloadCatalog } = useCatalog();

  const [tab, setTab] = useState<AdminTab>('shops');
  const [shops, setShops] = useState<Shop[]>([]);
  const [prices, setPrices] = useState<ShopPrice[]>([]);
  const [samplePrices, setSamplePrices] = useState<SampleShopPrice[]>([]);
  const [sampleEdits, setSampleEdits] = useState<Record<string, string>>({});
  const [seedingSample, setSeedingSample] = useState(false);
  const [savingSampleCell, setSavingSampleCell] = useState<string | null>(null);
  const [profiles, setProfiles] = useState<UserProfile[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [products, setProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(false);
  const [bulkPublishingPrices, setBulkPublishingPrices] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  // Add/Edit Product Form
  const [editingProduct, setEditingProduct] = useState<Product | null>(null);
  const [prodName, setProdName] = useState('');
  const [prodCategoryId, setProdCategoryId] = useState('');
  const [prodUnit, setProdUnit] = useState('kg');
  const [prodImageUrl, setProdImageUrl] = useState('');
  const [prodPopular, setProdPopular] = useState(true);
  const [uploadingProdImg, setUploadingProdImg] = useState(false);

  // Add Category Form
  const [catName, setCatName] = useState('');
  const [catDesc, setCatDesc] = useState('');
  const [catOrder, setCatOrder] = useState('10');

  // Admin Add Shop Form
  const [showAddShop, setShowAddShop] = useState(false);
  const [newShopOwnerName, setNewShopOwnerName] = useState('');
  const [newShopName, setNewShopName] = useState('');
  const [newShopPhone, setNewShopPhone] = useState('');
  const [newShopArea, setNewShopArea] = useState(CHENNAI_AREAS[0].name);
  const [newShopAddress, setNewShopAddress] = useState('');
  const [newShopLat, setNewShopLat] = useState(CHENNAI_DEFAULT_CENTER.lat);
  const [newShopLng, setNewShopLng] = useState(CHENNAI_DEFAULT_CENTER.lng);
  const [newShopPhotoUrl, setNewShopPhotoUrl] = useState('');
  const [uploadingShopImg, setUploadingShopImg] = useState(false);

  const loadAdminData = useCallback(async () => {
    if (!isAdmin || !firebaseUser) return;
    setLoading(true);
    setError(null);
    try {
      await seedInitialCatalogIfEmptyAdmin();
      await seedAllSamplePricesAdmin(firebaseUser.uid);
      const [allShops, allPrices, allSamplePrices, allProfiles, allCats, allProds] =
        await Promise.all([
          fetchAllShopsAdmin(),
          fetchAllPricesAdmin(),
          fetchSamplePrices(),
          fetchAllProfilesAdmin(),
          fetchCategories(),
          fetchProducts(),
        ]);
      setShops(allShops);
      setPrices(allPrices);
      setSamplePrices(allSamplePrices);
      setProfiles(allProfiles);
      setCategories(allCats);
      setProducts(allProds);
      if (!prodCategoryId && allCats.length > 0) {
        setProdCategoryId(allCats[0].id);
      }
      await reloadCatalog();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed loading admin records.');
    } finally {
      setLoading(false);
    }
  }, [firebaseUser, isAdmin, prodCategoryId, reloadCatalog]);

  useEffect(() => {
    if (isAdmin) {
      loadAdminData();
    }
  }, [isAdmin, loadAdminData]);

  if (authLoading) {
    return (
      <div className="max-w-7xl mx-auto px-4 py-16">
        <div className="h-44 rounded-2xl bg-slate-100 animate-pulse" />
      </div>
    );
  }

  if (!firebaseUser || !isAdmin) {
    return (
      <div className="min-h-[75vh] bg-theme-fresh py-16 px-4">
        <div className="max-w-md mx-auto bg-white border border-emerald-200 rounded-2xl p-8 text-center shadow-md">
          <ShieldAlert className="w-10 h-10 text-orange-500 mx-auto mb-3" />
          <h1 className="text-xl font-bold text-slate-900">Administrator Access Required</h1>
          <p className="text-sm text-slate-600 mt-2 leading-relaxed">
            Only authorized Nearby Price administrators can view customer records, approve Chennai shops, verify prices, and manage the product catalogue. Public admin registration is disabled.
          </p>

          {!firebaseUser ? (
            <button
              type="button"
              onClick={() => signInWithGoogle('customer')}
              className="mt-6 w-full py-2.5 px-4 rounded-xl bg-green-600 text-white text-sm font-semibold hover:bg-green-700 cursor-pointer"
            >
              Sign In with Authorized Admin Google Account
            </button>
          ) : (
            <div className="mt-6 space-y-3">
              <p className="text-xs text-red-700 bg-red-50 border border-red-200 rounded-lg px-3 py-2">
                Signed in as {firebaseUser.email}, which does not have administrator privileges.
              </p>
              <button
                type="button"
                onClick={() => logout()}
                className="inline-flex items-center gap-2 px-4 py-2 rounded-xl border border-slate-200 text-xs font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer"
              >
                <LogOut className="w-4 h-4" />
                <span>Sign Out</span>
              </button>
            </div>
          )}
        </div>
      </div>
    );
  }

  const pendingShopsCount = shops.filter((s) => s.status === 'pending').length;
  const pendingPricesCount = prices.filter((p) => p.status === 'pending').length;
  const pendingSampleEdits = samplePrices.filter((p) => p.approvalStatus === 'pending');

  const handleShopDecision = async (shop: Shop, status: 'approved' | 'rejected') => {
    setError(null);
    try {
      await updateShopStatusAdmin(shop, status);
      setNotice(`${shop.shopName} marked as ${status}.`);
      await loadAdminData();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed updating shop status.');
    }
  };

  const handlePriceDecision = async (priceDoc: ShopPrice, status: 'approved' | 'rejected') => {
    setError(null);
    try {
      await updatePriceStatusAdmin(priceDoc, status);
      setNotice(`${priceDoc.productName} at ${priceDoc.shopName} marked as ${status}.`);
      await loadAdminData();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed updating price status.');
    }
  };

  const handleUploadProductPhoto = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploadingProdImg(true);
    try {
      const url = await uploadImageFile(file);
      setProdImageUrl(url);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed uploading product image.');
    } finally {
      setUploadingProdImg(false);
    }
  };

  const handleSaveProduct = async (e: React.FormEvent) => {
    e.preventDefault();
    const cat = categories.find((c) => c.id === prodCategoryId) || categories[0];
    if (!cat || !prodName.trim()) return;
    try {
      await saveProductAdmin(
        {
          id: editingProduct?.id,
          name: prodName,
          categoryId: cat.id,
          categoryName: cat.name,
          unit: prodUnit,
          imageUrl: prodImageUrl,
          imageFocalPoint: editingProduct?.imageFocalPoint || 'center center',
          isPopular: prodPopular,
          isActive: true,
        },
        editingProduct || undefined
      );
      setNotice(editingProduct ? `Updated ${prodName}.` : `Added ${prodName} to catalogue.`);
      setEditingProduct(null);
      setProdName('');
      setProdUnit('kg');
      setProdImageUrl('');
      await loadAdminData();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed saving product.');
    }
  };

  const handleSaveCategory = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!catName.trim()) return;
    try {
      await saveCategoryAdmin({
        name: catName,
        description: catDesc,
        sortOrder: Number(catOrder) || 10,
      });
      setNotice(`Category "${catName}" saved.`);
      setCatName('');
      setCatDesc('');
      await loadAdminData();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed saving category.');
    }
  };

  return (
    <div className="bg-theme-fresh min-h-[85vh]">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 py-10 space-y-6">
        <div className="bg-gradient-to-r from-emerald-700 via-green-600 to-emerald-800 border-b-4 border-amber-400 rounded-2xl p-6 text-white shadow-md flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <div className="flex items-center gap-2 text-amber-200 text-xs font-bold mb-1">
              <ShieldCheck className="w-4 h-4" />
              <span>Protected Administrator Console</span>
            </div>
            <h1 className="font-display text-3xl font-extrabold">
              Nearby Price Admin Dashboard
            </h1>
          </div>
          <button
            type="button"
            onClick={() => logout()}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-white text-slate-800 text-xs font-semibold hover:bg-amber-50 cursor-pointer self-start"
          >
            <LogOut className="w-4 h-4" />
            <span>Sign Out</span>
          </button>
        </div>

        {/* Navigation Tabs */}
        <div className="flex flex-wrap gap-2 p-1.5 bg-white border border-emerald-200 rounded-2xl w-fit shadow-xs">
          <button
            type="button"
            onClick={() => setTab('shops')}
            className={`px-4 py-2 rounded-xl text-xs font-semibold transition-colors cursor-pointer ${
              tab === 'shops' ? 'bg-green-600 text-white shadow-xs' : 'text-slate-700 hover:bg-emerald-50'
            }`}
          >
            Shop Approvals ({pendingShopsCount} pending)
          </button>
          <button
            type="button"
            onClick={() => setTab('prices')}
            className={`px-4 py-2 rounded-xl text-xs font-semibold transition-colors cursor-pointer ${
              tab === 'prices' ? 'bg-green-600 text-white shadow-xs' : 'text-slate-700 hover:bg-emerald-50'
            }`}
          >
            Price Approvals ({pendingPricesCount} pending)
          </button>
          <button
            type="button"
            onClick={() => setTab('sample_prices')}
            className={`px-4 py-2 rounded-xl text-xs font-semibold transition-colors cursor-pointer ${
              tab === 'sample_prices'
                ? 'bg-orange-500 text-white shadow-xs'
                : 'text-slate-700 hover:bg-amber-50'
            }`}
          >
            Sample 3-Shop Prices ({pendingSampleEdits.length} pending)
          </button>
          <button
            type="button"
            onClick={() => setTab('catalog')}
            className={`px-4 py-2 rounded-xl text-xs font-semibold transition-colors cursor-pointer ${
              tab === 'catalog' ? 'bg-green-600 text-white shadow-xs' : 'text-slate-700 hover:bg-emerald-50'
            }`}
          >
            Products &amp; Categories ({products.length})
          </button>
          <button
            type="button"
            onClick={() => setTab('customers')}
            className={`px-4 py-2 rounded-xl text-xs font-semibold transition-colors cursor-pointer ${
              tab === 'customers' ? 'bg-green-600 text-white shadow-xs' : 'text-slate-700 hover:bg-emerald-50'
            }`}
          >
            Registered Users ({profiles.length})
          </button>
        </div>

      {error && (
        <div className="bg-red-50 border border-red-200 rounded-xl px-4 py-3 text-xs text-red-700 flex items-center gap-2">
          <AlertCircle className="w-4 h-4 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {notice && (
        <div className="bg-green-50 border border-green-200 rounded-xl px-4 py-3 text-xs text-green-800 flex items-center gap-2">
          <Check className="w-4 h-4 shrink-0" />
          <span>{notice}</span>
        </div>
      )}

      {loading ? (
        <div className="h-48 rounded-2xl bg-slate-100 animate-pulse" />
      ) : (
        <>
          {tab === 'shops' && (
            <div className="space-y-6">
              <div className="bg-white border border-slate-200 rounded-2xl p-6">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-4">
                  <div>
                    <h2 className="text-lg font-bold text-slate-900">
                      Shop Registrations ({shops.length})
                    </h2>
                    <p className="text-xs text-slate-500 mt-0.5">
                      Approved shops appear immediately on{' '}
                      <Link to="/nearby-shops" className="text-green-700 font-semibold underline">
                        Nearby Shops
                      </Link>
                      .
                    </p>
                  </div>
                  <div className="flex flex-wrap items-center gap-2 self-start">
                    {pendingShopsCount > 0 && (
                      <button
                        type="button"
                        onClick={async () => {
                          setError(null);
                          try {
                            const count = await approveAllPendingShopsAdmin(
                              shops.filter((s) => s.status === 'pending')
                            );
                            setNotice(`Approved ${count} pending shop(s).`);
                            await loadAdminData();
                          } catch (err) {
                            setError(err instanceof Error ? err.message : 'Batch approval failed.');
                          }
                        }}
                        className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-green-600 text-white text-xs font-semibold hover:bg-green-700 cursor-pointer"
                      >
                        <Check className="w-4 h-4" />
                        <span>Approve All Pending ({pendingShopsCount})</span>
                      </button>
                    )}
                    <Link
                      to="/shop-owner/dashboard"
                      className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-slate-200 bg-white text-slate-800 text-xs font-semibold hover:bg-slate-50"
                    >
                      <span>Add Photos &amp; Prices to Shops</span>
                    </Link>
                    <button
                      type="button"
                      onClick={() => setShowAddShop((v) => !v)}
                      className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-orange-500 text-white text-xs font-semibold hover:bg-orange-600 cursor-pointer"
                    >
                      <Store className="w-4 h-4" />
                      <span>{showAddShop ? 'Close Add Shop Form' : 'Register New Shop'}</span>
                    </button>
                  </div>
                </div>

                {showAddShop && (
                  <form
                    onSubmit={async (e) => {
                      e.preventDefault();
                      if (!firebaseUser) return;
                      setError(null);
                      try {
                        await createShop({
                          ownerUid: firebaseUser.uid,
                          ownerName: newShopOwnerName,
                          shopName: newShopName,
                          businessPhone: newShopPhone,
                          address: newShopAddress,
                          area: newShopArea,
                          lat: newShopLat,
                          lng: newShopLng,
                          photoUrl: newShopPhotoUrl,
                          status: 'approved',
                        });
                        setNotice(`Added and approved "${newShopName}".`);
                        setShowAddShop(false);
                        setNewShopOwnerName('');
                        setNewShopName('');
                        setNewShopPhone('');
                        setNewShopAddress('');
                        setNewShopPhotoUrl('');
                        await loadAdminData();
                      } catch (err) {
                        setError(err instanceof Error ? err.message : 'Failed adding shop.');
                      }
                    }}
                    className="mb-6 bg-green-50/40 border border-slate-200 rounded-xl p-5 space-y-4"
                  >
                    <h3 className="text-sm font-bold text-slate-900">
                      Onboard Real Chennai Shop (Auto-Approved)
                    </h3>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <input
                        type="text"
                        required
                        value={newShopName}
                        onChange={(e) => setNewShopName(e.target.value)}
                        placeholder="Shop Name"
                        className="px-3 py-2 rounded-lg border border-slate-200 bg-white text-sm"
                      />
                      <input
                        type="text"
                        required
                        value={newShopOwnerName}
                        onChange={(e) => setNewShopOwnerName(e.target.value)}
                        placeholder="Owner Name"
                        className="px-3 py-2 rounded-lg border border-slate-200 bg-white text-sm"
                      />
                      <input
                        type="tel"
                        required
                        value={newShopPhone}
                        onChange={(e) => setNewShopPhone(e.target.value)}
                        placeholder="Business Phone (+91...)"
                        className="px-3 py-2 rounded-lg border border-slate-200 bg-white text-sm"
                      />
                      <select
                        value={newShopArea}
                        onChange={(e) => {
                          const areaName = e.target.value;
                          setNewShopArea(areaName);
                          const match = CHENNAI_AREAS.find((a) => a.name === areaName);
                          if (match) {
                            setNewShopLat(match.lat);
                            setNewShopLng(match.lng);
                          }
                        }}
                        className="px-3 py-2 rounded-lg border border-slate-200 bg-white text-sm"
                      >
                        {CHENNAI_AREAS.map((a) => (
                          <option key={a.name} value={a.name}>
                            {a.name} ({a.pincode})
                          </option>
                        ))}
                      </select>
                    </div>
                    <input
                      type="text"
                      required
                      value={newShopAddress}
                      onChange={(e) => setNewShopAddress(e.target.value)}
                      placeholder="Full Shop Address in Chennai"
                      className="w-full px-3 py-2 rounded-lg border border-slate-200 bg-white text-sm"
                    />
                    <div>
                      <div className="flex items-center justify-between text-xs text-slate-600 mb-1">
                        <span className="inline-flex items-center gap-1 font-semibold">
                          <MapPin className="w-3.5 h-3.5 text-orange-500" />
                          Click map to set exact shop pin
                        </span>
                        <span className="font-mono-num">
                          {newShopLat.toFixed(4)}, {newShopLng.toFixed(4)}
                        </span>
                      </div>
                      <ChennaiMap
                        centerLat={newShopLat}
                        centerLng={newShopLng}
                        pickMode
                        pickedLat={newShopLat}
                        pickedLng={newShopLng}
                        onPickLocation={(lat, lng) => {
                          setNewShopLat(lat);
                          setNewShopLng(lng);
                        }}
                        heightClass="h-44"
                      />
                    </div>
                    <div className="flex items-center gap-3">
                      <label className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-slate-200 bg-white text-xs font-semibold cursor-pointer">
                        <ImagePlus className="w-4 h-4 text-green-600" />
                        <span>{uploadingShopImg ? 'Uploading...' : 'Upload Shop Photo'}</span>
                        <input
                          type="file"
                          accept="image/jpeg,image/png,image/webp"
                          onChange={async (e) => {
                            const file = e.target.files?.[0];
                            if (!file) return;
                            setUploadingShopImg(true);
                            try {
                              const url = await uploadImageFile(file);
                              setNewShopPhotoUrl(url);
                            } catch (err) {
                              setError(err instanceof Error ? err.message : 'Upload failed.');
                            } finally {
                              setUploadingShopImg(false);
                            }
                          }}
                          className="hidden"
                        />
                      </label>
                      {newShopPhotoUrl && (
                        <img
                          src={newShopPhotoUrl}
                          alt="New shop preview"
                          className="w-16 h-12 rounded object-cover border border-slate-200"
                        />
                      )}
                      <button
                        type="submit"
                        className="ml-auto px-5 py-2 rounded-xl bg-green-600 text-white text-xs font-semibold hover:bg-green-700 cursor-pointer"
                      >
                        Save &amp; Approve Shop
                      </button>
                    </div>
                  </form>
                )}

                {shops.length === 0 ? (
                  <p className="text-sm text-slate-500">No shop registrations submitted yet.</p>
                ) : (
                <div className="space-y-4">
                  {shops.map((s) => (
                    <div
                      key={s.id}
                      className="border border-slate-200 rounded-xl p-4 flex flex-col md:flex-row md:items-center justify-between gap-4"
                    >
                      <div className="flex items-start gap-4">
                        {s.photoUrl && (
                          <img
                            src={s.photoUrl}
                            alt={s.shopName}
                            referrerPolicy="no-referrer"
                            className="w-20 h-16 rounded-lg object-cover border border-slate-200 shrink-0"
                          />
                        )}
                        <div>
                          <div className="flex items-center gap-2 text-xs font-semibold">
                            <span
                              className={
                                s.status === 'approved'
                                  ? 'text-green-700'
                                  : s.status === 'rejected'
                                    ? 'text-red-700'
                                    : 'text-orange-600'
                              }
                            >
                              {s.status.toUpperCase()}
                            </span>
                            <span aria-hidden="true" className="text-slate-300">·</span>
                            <span className="text-slate-500">{s.area}, Chennai</span>
                          </div>
                          <h3 className="text-base font-bold text-slate-900 mt-0.5">{s.shopName}</h3>
                          <p className="text-xs text-slate-600">
                            Owner: {s.ownerName} · {s.businessPhone}
                          </p>
                          <p className="text-xs text-slate-500 mt-0.5">{s.address}</p>
                        </div>
                      </div>

                      <div className="flex items-center gap-2 shrink-0">
                        <button
                          type="button"
                          onClick={() => handleShopDecision(s, 'approved')}
                          className="inline-flex items-center gap-1 px-3.5 py-2 rounded-lg bg-green-600 text-white text-xs font-semibold hover:bg-green-700 cursor-pointer"
                        >
                          <Check className="w-3.5 h-3.5" />
                          <span>Approve</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => handleShopDecision(s, 'rejected')}
                          className="inline-flex items-center gap-1 px-3.5 py-2 rounded-lg border border-red-200 text-red-700 text-xs font-semibold hover:bg-red-50 cursor-pointer"
                        >
                          <X className="w-3.5 h-3.5" />
                          <span>Reject</span>
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
              </div>
            </div>
          )}

          {tab === 'prices' && (
            <div className="bg-white border border-slate-200 rounded-2xl p-6">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-4">
                <div>
                  <h2 className="text-lg font-bold text-slate-900">
                    Submitted Shop Prices ({prices.length})
                  </h2>
                  <p className="text-xs text-slate-500 mt-0.5">
                    Approved prices immediately appear in Products, Compare Prices, and Shopping List Estimated Totals.
                  </p>
                </div>
                <div className="flex flex-wrap items-center gap-2 self-start">
                  {shops.some((s) => s.status === 'approved') && products.length > 0 && (
                    <button
                      type="button"
                      disabled={bulkPublishingPrices}
                      onClick={async () => {
                        const approvedList = shops.filter((s) => s.status === 'approved');
                        if (approvedList.length === 0) return;
                        setBulkPublishingPrices(true);
                        setError(null);
                        setNotice(null);
                        try {
                          let totalAdded = 0;
                          for (let i = 0; i < approvedList.length; i += 1) {
                            const shop = approvedList[i];
                            const existingShopPrices = prices.filter((p) => p.shopId === shop.id);
                            const existingProdIds = new Set(
                              existingShopPrices.map((p) => p.productId)
                            );
                            const missingProds = products.filter(
                              (prod) => prod.isActive && !existingProdIds.has(prod.id)
                            );
                            const targets =
                              missingProds.length > 0
                                ? missingProds
                                : products.filter((prod) => prod.isActive);
                            const items = targets.map((prod) => ({
                              product: prod,
                              price: getSuggestedChennaiPrice(prod, i),
                              unit: prod.unit,
                            }));
                            const { created, updated } = await bulkUpsertShopPrices({
                              shop,
                              items,
                              validDays: 14,
                              status: 'approved',
                              existingPrices: existingShopPrices,
                              isAdminActor: true,
                            });
                            totalAdded += created + updated;
                          }
                          setNotice(
                            `Published ${totalAdded} verified Chennai product price(s) across ${approvedList.length} approved shop(s)!`
                          );
                          await loadAdminData();
                        } catch (err) {
                          setError(
                            err instanceof Error
                              ? err.message
                              : 'Could not auto-fill prices for approved shops.'
                          );
                        } finally {
                          setBulkPublishingPrices(false);
                        }
                      }}
                      className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-orange-500 text-white text-xs font-semibold hover:bg-orange-600 disabled:opacity-60 cursor-pointer"
                    >
                      <Plus className="w-4 h-4" />
                      <span>
                        {bulkPublishingPrices
                          ? 'Publishing Prices...'
                          : 'Fill Chennai Prices for Every Product'}
                      </span>
                    </button>
                  )}
                  <Link
                    to="/shop-owner/dashboard"
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-slate-200 bg-white text-slate-800 text-xs font-semibold hover:bg-slate-50"
                  >
                    <span>Enter Shop Price List</span>
                  </Link>
                  {pendingPricesCount > 0 && (
                    <button
                      type="button"
                      onClick={async () => {
                        setError(null);
                        try {
                          const count = await approveAllPendingPricesAdmin(
                            prices.filter((p) => p.status === 'pending')
                          );
                          setNotice(`Approved ${count} pending price(s) — now live for customers!`);
                          await loadAdminData();
                        } catch (err) {
                          setError(err instanceof Error ? err.message : 'Batch approval failed.');
                        }
                      }}
                      className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-green-600 text-white text-xs font-semibold hover:bg-green-700 cursor-pointer"
                    >
                      <Check className="w-4 h-4" />
                      <span>Approve All Pending ({pendingPricesCount})</span>
                    </button>
                  )}
                </div>
              </div>
              {prices.length === 0 ? (
                <p className="text-sm text-slate-500">No shop prices submitted yet.</p>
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
                        <th className="py-2 pr-3 font-semibold">Updated</th>
                        <th className="py-2 font-semibold text-right">Action</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {prices.map((p) => {
                        const matchedShop = shops.find((s) => s.id === p.shopId);
                        const thumbUrl = p.priceImageUrl || matchedShop?.photoUrl || '';
                        return (
                        <tr key={p.id}>
                          <td className="py-3 pr-3 font-medium text-slate-900">{p.shopName}</td>
                          <td className="py-3 pr-3 text-slate-700">{p.productName}</td>
                          <td className="py-3 pr-3">
                            {thumbUrl ? (
                              <img
                                src={thumbUrl}
                                alt={`${p.productName} at ${p.shopName}`}
                                referrerPolicy="no-referrer"
                                className="w-10 h-10 rounded-lg object-cover border border-slate-200"
                              />
                            ) : (
                              <span className="text-xs text-slate-400">—</span>
                            )}
                          </td>
                          <td className="py-3 pr-3 font-mono-num font-bold">
                            {formatINR(p.price)} / {p.unit}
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
                              {p.status}
                            </span>
                          </td>
                          <td className="py-3 pr-3 text-xs text-slate-500">
                            {formatTimestamp(p.updatedAt)}
                          </td>
                          <td className="py-3 text-right space-x-2 whitespace-nowrap">
                            <button
                              type="button"
                              onClick={() => handlePriceDecision(p, 'approved')}
                              className="px-2.5 py-1 rounded bg-green-600 text-white text-xs font-semibold hover:bg-green-700 cursor-pointer"
                            >
                              Approve
                            </button>
                            <button
                              type="button"
                              onClick={() => handlePriceDecision(p, 'rejected')}
                              className="px-2.5 py-1 rounded border border-red-200 text-red-700 text-xs font-semibold hover:bg-red-50 cursor-pointer"
                            >
                              Reject
                            </button>
                          </td>
                        </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          )}

          {tab === 'catalog' && (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
              {/* Left: Product & Category Forms */}
              <div className="lg:col-span-5 space-y-6">
                <form
                  onSubmit={handleSaveProduct}
                  className="bg-white border border-slate-200 rounded-2xl p-5 space-y-3.5"
                >
                  <div className="flex items-center justify-between">
                    <h2 className="text-base font-bold text-slate-900">
                      {editingProduct ? `Edit ${editingProduct.name}` : 'Add New Product'}
                    </h2>
                    {editingProduct && (
                      <button
                        type="button"
                        onClick={() => {
                          setEditingProduct(null);
                          setProdName('');
                          setProdImageUrl('');
                        }}
                        className="text-xs text-slate-500 hover:text-slate-900 cursor-pointer"
                      >
                        Cancel Edit
                      </button>
                    )}
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">
                      Product Name
                    </label>
                    <input
                      type="text"
                      required
                      value={prodName}
                      onChange={(e) => setProdName(e.target.value)}
                      placeholder="e.g. Banana (Yelakki)"
                      className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm"
                    />
                  </div>

                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="block text-xs font-semibold text-slate-700 mb-1">
                        Category
                      </label>
                      <select
                        value={prodCategoryId}
                        onChange={(e) => setProdCategoryId(e.target.value)}
                        className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm bg-white"
                      >
                        {categories.map((c) => (
                          <option key={c.id} value={c.id}>
                            {c.name}
                          </option>
                        ))}
                      </select>
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-slate-700 mb-1">
                        Unit
                      </label>
                      <input
                        type="text"
                        required
                        value={prodUnit}
                        onChange={(e) => setProdUnit(e.target.value)}
                        placeholder="kg / litre / packet"
                        className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">
                      Product Image
                    </label>
                    <div className="flex items-center gap-3">
                      <label className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-slate-200 bg-slate-50 text-xs font-semibold cursor-pointer">
                        <ImagePlus className="w-4 h-4 text-green-600" />
                        <span>{uploadingProdImg ? 'Uploading...' : 'Upload Photo'}</span>
                        <input
                          type="file"
                          accept="image/jpeg,image/png,image/webp"
                          onChange={handleUploadProductPhoto}
                          className="hidden"
                        />
                      </label>
                      {prodImageUrl && (
                        <img
                          src={prodImageUrl}
                          alt="Preview"
                          className="w-14 h-10 object-cover rounded border border-slate-200"
                        />
                      )}
                    </div>
                  </div>

                  <label className="inline-flex items-center gap-2 text-xs font-medium text-slate-700 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={prodPopular}
                      onChange={(e) => setProdPopular(e.target.checked)}
                    />
                    <span>Feature in Popular Products</span>
                  </label>

                  <button
                    type="submit"
                    className="w-full py-2.5 rounded-xl bg-green-600 text-white text-sm font-semibold hover:bg-green-700 cursor-pointer"
                  >
                    {editingProduct ? 'Save Product Changes' : 'Add Product'}
                  </button>
                </form>

                {/* Add Category */}
                <form
                  onSubmit={handleSaveCategory}
                  className="bg-white border border-slate-200 rounded-2xl p-5 space-y-3"
                >
                  <h2 className="text-base font-bold text-slate-900">Add Grocery Category</h2>
                  <input
                    type="text"
                    required
                    value={catName}
                    onChange={(e) => setCatName(e.target.value)}
                    placeholder="Category name"
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm"
                  />
                  <input
                    type="text"
                    value={catDesc}
                    onChange={(e) => setCatDesc(e.target.value)}
                    placeholder="Short description"
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm"
                  />
                  <input
                    type="number"
                    value={catOrder}
                    onChange={(e) => setCatOrder(e.target.value)}
                    placeholder="Sort order"
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm"
                  />
                  <button
                    type="submit"
                    className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-orange-500 text-white text-xs font-semibold hover:bg-orange-600 cursor-pointer"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    <span>Add Category</span>
                  </button>
                </form>
              </div>

              {/* Right: Existing Products & Categories */}
              <div className="lg:col-span-7 space-y-6">
                <div className="bg-white border border-slate-200 rounded-2xl p-5">
                  <h2 className="text-base font-bold text-slate-900 mb-3">
                    Active Products ({products.length})
                  </h2>
                  <div className="divide-y divide-slate-100">
                    {products.map((p) => (
                      <div key={p.id} className="py-2.5 flex items-center justify-between gap-3">
                        <div className="flex items-center gap-3">
                          {p.imageUrl && (
                            <img
                              src={p.imageUrl}
                              alt={p.name}
                              className="w-10 h-10 rounded-lg object-cover border border-slate-200"
                            />
                          )}
                          <div>
                            <p className="text-sm font-semibold text-slate-900">{p.name}</p>
                            <p className="text-xs text-slate-500">
                              {p.categoryName} · {p.unit}
                            </p>
                          </div>
                        </div>
                        <div className="flex items-center gap-3">
                          <button
                            type="button"
                            onClick={() => {
                              setEditingProduct(p);
                              setProdName(p.name);
                              setProdCategoryId(p.categoryId);
                              setProdUnit(p.unit);
                              setProdImageUrl(p.imageUrl);
                              setProdPopular(p.isPopular);
                            }}
                            className="text-xs font-semibold text-green-700 hover:underline cursor-pointer"
                          >
                            Edit
                          </button>
                          <button
                            type="button"
                            aria-label={`Delete ${p.name}`}
                            onClick={async () => {
                              await deleteProductAdmin(p.id);
                              await loadAdminData();
                            }}
                            className="text-slate-400 hover:text-red-600 cursor-pointer"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>

                <div className="bg-white border border-slate-200 rounded-2xl p-5">
                  <h2 className="text-base font-bold text-slate-900 mb-3">
                    Categories ({categories.length})
                  </h2>
                  <div className="divide-y divide-slate-100">
                    {categories.map((c) => (
                      <div key={c.id} className="py-2.5 flex items-center justify-between">
                        <div>
                          <p className="text-sm font-semibold text-slate-900">{c.name}</p>
                          <p className="text-xs text-slate-500">{c.description}</p>
                        </div>
                        <button
                          type="button"
                          aria-label={`Delete ${c.name}`}
                          onClick={async () => {
                            await deleteCategoryAdmin(c.id);
                            await loadAdminData();
                          }}
                          className="text-slate-400 hover:text-red-600 cursor-pointer"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          )}

          {tab === 'sample_prices' && (
            <div className="space-y-6">
              <div className="bg-white border border-amber-200 rounded-2xl p-6">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-4">
                  <div>
                    <div className="flex items-center gap-2 mb-1">
                      <span className="px-2 py-0.5 rounded-md bg-amber-100 text-amber-900 text-[10px] font-bold border border-amber-300">
                        SAMPLE DATA
                      </span>
                      <h2 className="text-lg font-bold text-slate-900">
                        Quickart · Freshmart · Dailymart (72 Sample Prices)
                      </h2>
                    </div>
                    <p className="text-xs text-slate-600">
                      Illustrative prices stored in <code className="font-mono">sample_prices</code>, kept strictly separate from verified production stores.
                    </p>
                  </div>
                  <div className="flex flex-wrap items-center gap-2 self-start">
                    <button
                      type="button"
                      disabled={seedingSample}
                      onClick={async () => {
                        setSeedingSample(true);
                        setError(null);
                        try {
                          const res = await seedAllSamplePricesAdmin(firebaseUser.uid);
                          setNotice(
                            res.created > 0
                              ? `Seeded ${res.created} sample price(s) into Firestore (${res.total} total).`
                              : `All ${res.total} sample prices (24 products × 3 shops) are already synced.`
                          );
                          await loadAdminData();
                        } catch (err) {
                          setError(
                            err instanceof Error ? err.message : 'Failed seeding sample prices.'
                          );
                        } finally {
                          setSeedingSample(false);
                        }
                      }}
                      className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-amber-500 text-white text-xs font-semibold hover:bg-amber-600 disabled:opacity-60 cursor-pointer"
                    >
                      <Plus className="w-4 h-4" />
                      <span>
                        {seedingSample ? 'Syncing...' : 'Sync All 72 Sample Prices'}
                      </span>
                    </button>

                    {pendingSampleEdits.length > 0 && (
                      <button
                        type="button"
                        onClick={async () => {
                          setError(null);
                          try {
                            const count = await approveAllPendingSamplePricesAdmin(
                              pendingSampleEdits,
                              firebaseUser.uid
                            );
                            setNotice(`Approved ${count} pending sample price edit(s).`);
                            await loadAdminData();
                          } catch (err) {
                            setError(
                              err instanceof Error
                                ? err.message
                                : 'Failed approving pending sample edits.'
                            );
                          }
                        }}
                        className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-green-600 text-white text-xs font-semibold hover:bg-green-700 cursor-pointer"
                      >
                        <Check className="w-4 h-4" />
                        <span>Approve All Sample Edits ({pendingSampleEdits.length})</span>
                      </button>
                    )}
                  </div>
                </div>

                {pendingSampleEdits.length > 0 && (
                  <div className="mb-6 bg-orange-50/70 border border-orange-200 rounded-xl p-4">
                    <h3 className="text-sm font-bold text-slate-900 mb-3">
                      Pending Shop Owner Sample Price Edits ({pendingSampleEdits.length})
                    </h3>
                    <div className="divide-y divide-orange-200/70">
                      {pendingSampleEdits.map((sp) => (
                        <div
                          key={sp.id}
                          className="py-2.5 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs"
                        >
                          <div>
                            <span className="font-bold text-slate-900">{sp.shopName}</span>
                            <span className="mx-1.5 text-slate-400">·</span>
                            <span className="font-semibold text-slate-800">
                              {sp.productName} ({sp.unit})
                            </span>
                            <span className="mx-1.5 text-slate-400">·</span>
                            <span className="text-slate-600">
                              Current: {formatINR(sp.price)} → Proposed:{' '}
                              <strong className="text-green-700 font-mono-num">
                                {formatINR(sp.pendingPrice || sp.price)}
                              </strong>
                            </span>
                          </div>
                          <div className="flex items-center gap-2 shrink-0">
                            <button
                              type="button"
                              onClick={async () => {
                                await approveSamplePriceAdmin(sp, true, firebaseUser.uid);
                                setNotice(`Approved ${sp.shopName} price for ${sp.productName}.`);
                                await loadAdminData();
                              }}
                              className="px-3 py-1 rounded-lg bg-green-600 text-white font-semibold hover:bg-green-700 cursor-pointer"
                            >
                              Approve
                            </button>
                            <button
                              type="button"
                              onClick={async () => {
                                await approveSamplePriceAdmin(sp, false, firebaseUser.uid);
                                setNotice(`Rejected proposed sample edit for ${sp.productName}.`);
                                await loadAdminData();
                              }}
                              className="px-3 py-1 rounded-lg border border-red-200 bg-white text-red-700 font-semibold hover:bg-red-50 cursor-pointer"
                            >
                              Reject
                            </button>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                <div className="overflow-x-auto border border-slate-200 rounded-xl">
                  <table className="w-full text-left border-collapse text-sm">
                    <thead>
                      <tr className="bg-slate-50 border-b border-slate-200 text-xs text-slate-600">
                        <th className="py-2.5 px-4 font-semibold">Product</th>
                        {SAMPLE_SHOPS.map((s) => (
                          <th key={s.key} className="py-2.5 px-3 font-semibold">
                            {s.name} (₹)
                          </th>
                        ))}
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {INITIAL_PRODUCTS.map((prod) => {
                        const comp = getSampleComparisonForProduct(prod.id);
                        return (
                          <tr key={prod.id} className="hover:bg-slate-50/50">
                            <td className="py-2.5 px-4">
                              <div className="flex items-center gap-2.5">
                                <img
                                  src={prod.imageUrl}
                                  alt={prod.name}
                                  className="w-10 aspect-[4/3] rounded object-cover border border-slate-200 shrink-0"
                                />
                                <div>
                                  <p className="font-semibold text-slate-900">{prod.name}</p>
                                  <p className="text-[11px] text-slate-500">{prod.unit}</p>
                                </div>
                              </div>
                            </td>
                            {SAMPLE_SHOPS.map((shop) => {
                              const entry = comp?.pricesByShop.find((e) => e.key === shop.key);
                              const cellKey = `${shop.key}_${prod.id}`;
                              const val =
                                sampleEdits[cellKey] ?? (entry ? String(entry.price) : '');
                              return (
                                <td key={cellKey} className="py-2.5 px-3">
                                  <div className="inline-flex items-center gap-1.5">
                                    <input
                                      type="number"
                                      min="1"
                                      max="100000"
                                      step="0.5"
                                      aria-label={`${shop.name} sample price for ${prod.name}`}
                                      value={val}
                                      onChange={(e) =>
                                        setSampleEdits((prev) => ({
                                          ...prev,
                                          [cellKey]: e.target.value,
                                        }))
                                      }
                                      className="w-20 px-2 py-1 rounded-lg border border-slate-200 font-mono-num text-xs text-right"
                                    />
                                    <button
                                      type="button"
                                      disabled={savingSampleCell === cellKey}
                                      onClick={async () => {
                                        const num = Number(val);
                                        if (Number.isNaN(num) || num <= 0) return;
                                        setSavingSampleCell(cellKey);
                                        setError(null);
                                        try {
                                          await upsertSamplePriceEdit({
                                            shopKey: shop.key as SampleShopKey,
                                            shopName: shop.name,
                                            product: prod,
                                            basePrice: entry?.price || num,
                                            proposedPrice: num,
                                            isAdminActor: true,
                                            uid: firebaseUser.uid,
                                          });
                                          setNotice(
                                            `Saved ${shop.name} sample price for ${prod.name}: ${formatINR(num)}.`
                                          );
                                          await loadAdminData();
                                        } catch (err) {
                                          setError(
                                            err instanceof Error
                                              ? err.message
                                              : 'Failed updating sample price.'
                                          );
                                        } finally {
                                          setSavingSampleCell(null);
                                        }
                                      }}
                                      className="px-2 py-1 rounded-lg bg-green-600 text-white text-[11px] font-semibold hover:bg-green-700 disabled:opacity-60 cursor-pointer"
                                    >
                                      {savingSampleCell === cellKey ? '...' : 'Save'}
                                    </button>
                                  </div>
                                </td>
                              );
                            })}
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          )}

          {tab === 'customers' && (
            <div className="bg-white border border-slate-200 rounded-2xl p-6">
              <h2 className="text-lg font-bold text-slate-900 mb-4">
                Registered Customers &amp; Shop Owners ({profiles.length})
              </h2>
              {profiles.length === 0 ? (
                <p className="text-sm text-slate-500">No registered users yet.</p>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-left border-collapse text-sm">
                    <thead>
                      <tr className="border-b border-slate-200 text-xs text-slate-500">
                        <th className="py-2 pr-3 font-semibold">Full Name</th>
                        <th className="py-2 pr-3 font-semibold">Email</th>
                        <th className="py-2 pr-3 font-semibold">Phone</th>
                        <th className="py-2 pr-3 font-semibold">Role</th>
                        <th className="py-2 font-semibold">Preferred Location</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {profiles.map((u) => (
                        <tr key={u.uid}>
                          <td className="py-3 pr-3 font-semibold text-slate-900">{u.fullName}</td>
                          <td className="py-3 pr-3 text-slate-700">{u.email}</td>
                          <td className="py-3 pr-3 font-mono-num text-slate-600">
                            {u.phone || '—'}
                          </td>
                          <td className="py-3 pr-3 text-xs font-semibold text-green-700">
                            {u.role}
                          </td>
                          <td className="py-3 text-xs text-slate-500">
                            {u.preferredLocationName || '—'}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          )}
        </>
      )}
      </div>
    </div>
  );
}

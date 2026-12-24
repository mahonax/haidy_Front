import React, { useEffect, useState, useMemo } from "react";
import { STORE_API_BASE, apiFetch, isSafeImageUrl } from "./api/client";
import AdminPanel from "./components/AdminPanel";

const SHIPPING_FEE = 100;

export default function App() {
  const [view, setView] = useState("store"); // store | track | admin
  const [categories, setCategories] = useState([{ id: "all", nameAr: "الكل", nameEn: "All" }]);
  const [products, setProducts] = useState([]);
  const [activeCategory, setActiveCategory] = useState("all");
  const [loadingCatalog, setLoadingCatalog] = useState(true);

  const [selectedSizes, setSelectedSizes] = useState({});
  const [cart, setCart] = useState([]);
  const [cartOpen, setCartOpen] = useState(false);

  const [checkoutForm, setCheckoutForm] = useState({
    customerName: "",
    phone: "",
    city: "القاهرة",
    address: "",
    paymentMethod: "MANUAL_TRANSFER",
    paymentReference: "",
    promoCode: "",
  });
  const [promoInfo, setPromoInfo] = useState(null);
  const [receiptFile, setReceiptFile] = useState(null);
  const [checkoutStatus, setCheckoutStatus] = useState({ busy: false, error: "", success: null });

  const [trackForm, setTrackForm] = useState({ orderId: "", phoneLast4: "" });
  const [trackResult, setTrackResult] = useState({ error: "", order: null });

  async function fetchCatalog() {
    setLoadingCatalog(true);
    try {
      const data = await apiFetch(`${STORE_API_BASE}/catalog`);
      if (Array.isArray(data.categories) && data.categories.length > 0) {
        setCategories(data.categories);
      }
      setProducts(Array.isArray(data.products) ? data.products : []);
    } catch {
      // Keep current state on transient network error
    } finally {
      setLoadingCatalog(false);
    }
  }

  useEffect(() => {
    fetchCatalog();
  }, []);

  const filteredProducts = useMemo(() => {
    if (activeCategory === "all") return products;
    return products.filter((p) => p.category === activeCategory);
  }, [products, activeCategory]);

  const subtotal = useMemo(
    () => cart.reduce((sum, item) => sum + item.price * item.qty, 0),
    [cart]
  );
  const discount = promoInfo?.discountAmount || 0;
  const total = cart.length ? Math.max(0, subtotal - discount) + SHIPPING_FEE : 0;

  function addToCart(product) {
    const sizes = Array.isArray(product.sizes) ? product.sizes : ["S", "M", "L", "XL"];
    const size = selectedSizes[product.id] || sizes.find((s) => Number(product.stock?.[s] ?? 1) > 0) || sizes[0];
    if (Number(product.stock?.[size] ?? 1) <= 0) return;

    const variant = product.variants?.[0] || {};
    setCart((prev) => {
      const idx = prev.findIndex((i) => i.productId === product.id && i.size === size);
      if (idx >= 0) {
        const next = [...prev];
        next[idx] = { ...next[idx], qty: Math.min(10, next[idx].qty + 1) };
        return next;
      }
      return [
        ...prev,
        {
          productId: product.id,
          variantId: variant.id || "default",
          nameAr: product.nameAr,
          size,
          qty: 1,
          price: product.price,
          image: variant.image || "",
        },
      ];
    });
    setCartOpen(true);
  }

  async function applyPromo() {
    setCheckoutStatus((s) => ({ ...s, error: "" }));
    try {
      const res = await apiFetch(`${STORE_API_BASE}/promos/validate`, {
        method: "POST",
        body: JSON.stringify({ code: checkoutForm.promoCode, items: cart }),
      });
      setPromoInfo(res);
    } catch (err) {
      setPromoInfo(null);
      setCheckoutStatus((s) => ({ ...s, error: err.message }));
    }
  }

  async function submitOrder(e) {
    e.preventDefault();
    if (cart.length === 0) return;
    setCheckoutStatus({ busy: true, error: "", success: null });

    try {
      const created = await apiFetch(`${STORE_API_BASE}/orders`, {
        method: "POST",
        body: JSON.stringify({
          ...checkoutForm,
          items: cart.map((i) => ({ productId: i.productId, variantId: i.variantId, size: i.size, qty: i.qty })),
        }),
      });

      if (checkoutForm.paymentMethod === "MANUAL_TRANSFER" && receiptFile && created.receiptUploadToken) {
        const fd = new FormData();
        fd.append("receipt", receiptFile);
        await apiFetch(`${STORE_API_BASE}/orders/${encodeURIComponent(created.order.id)}/receipt`, {
          method: "POST",
          headers: { "x-receipt-token": created.receiptUploadToken },
          body: fd,
        });
      }

      setCart([]);
      setPromoInfo(null);
      setReceiptFile(null);
      setCheckoutStatus({ busy: false, error: "", success: created.order });
      fetchCatalog();
    } catch (err) {
      setCheckoutStatus({ busy: false, error: err.message, success: null });
    }
  }

  async function handleTrack(e) {
    e.preventDefault();
    setTrackResult({ error: "", order: null });
    try {
      const data = await apiFetch(`${STORE_API_BASE}/orders/track`, {
        method: "POST",
        body: JSON.stringify(trackForm),
      });
      setTrackResult({ error: "", order: data.order });
    } catch (err) {
      setTrackResult({ error: err.message, order: null });
    }
  }

  return (
    <div className="min-h-screen flex flex-col">
      <div className="bg-[#6E1535] text-white text-center text-xs py-2 px-4">
        شحن ثابت 100 ج.م لجميع المحافظات — المعاينة قبل الاستلام
      </div>

      <header className="sticky top-0 z-30 bg-[#FAF7F2]/95 backdrop-blur border-b border-stone-200">
        <div className="max-w-6xl mx-auto px-4 h-16 flex items-center justify-between">
          <button onClick={() => setView("store")} className="text-xl font-black tracking-widest text-[#6E1535]">
            HAIDY
          </button>
          <nav className="flex items-center gap-3 text-xs font-bold">
            <button onClick={() => setView("store")} className={view === "store" ? "text-[#6E1535]" : "text-stone-600"}>المتجر</button>
            <button onClick={() => setView("track")} className={view === "track" ? "text-[#6E1535]" : "text-stone-600"}>تتبع الطلب</button>
            <button onClick={() => setView("admin")} className={view === "admin" ? "text-[#6E1535]" : "text-stone-600"}>الإدارة</button>
            <button onClick={() => setCartOpen(true)} className="px-3.5 py-2 rounded-full bg-[#6E1535] text-white">
              السلة ({cart.reduce((s, i) => s + i.qty, 0)})
            </button>
          </nav>
        </div>
      </header>

      <main className="flex-1">
        {view === "admin" && (
          <AdminPanel onCatalogChanged={fetchCatalog} onClose={() => setView("store")} />
        )}

        {view === "track" && (
          <div className="max-w-lg mx-auto px-4 py-12 space-y-4">
            <h1 className="text-xl font-bold text-[#6E1535]">تتبع طلبك</h1>
            <form onSubmit={handleTrack} className="bg-white p-5 rounded-2xl border border-stone-200 space-y-3">
              <input
                placeholder="رقم الطلب (مثال: HD-12345)"
                value={trackForm.orderId}
                onChange={(e) => setTrackForm({ ...trackForm, orderId: e.target.value })}
                className="w-full px-3 py-2.5 rounded-xl border text-sm"
                required
              />
              <input
                placeholder="آخر 4 أرقام من الموبايل"
                maxLength={4}
                value={trackForm.phoneLast4}
                onChange={(e) => setTrackForm({ ...trackForm, phoneLast4: e.target.value })}
                className="w-full px-3 py-2.5 rounded-xl border text-sm"
                required
              />
              <button className="w-full py-2.5 rounded-xl bg-[#6E1535] text-white font-bold text-sm">بحث</button>
            </form>
            {trackResult.error && <div className="p-3 rounded-xl bg-red-50 text-red-700 text-xs">{trackResult.error}</div>}
            {trackResult.order && (
              <div className="bg-white p-5 rounded-2xl border border-stone-200 space-y-2 text-sm">
                <p className="font-bold">طلب #{trackResult.order.id}</p>
                <p>الحالة: <span className="font-bold text-[#6E1535]">{trackResult.order.status}</span></p>
                <p>الإجمالي: {trackResult.order.total} ج.م</p>
                <p>الدفع: {trackResult.order.paymentChannel}</p>
              </div>
            )}
          </div>
        )}

        {view === "store" && (
          <div className="max-w-6xl mx-auto px-4 py-8 space-y-6">
            <div className="flex flex-wrap gap-2">
              {categories.map((c) => (
                <button
                  key={c.id}
                  onClick={() => setActiveCategory(c.id)}
                  className={`px-4 py-2 rounded-full text-xs font-bold ${
                    activeCategory === c.id ? "bg-[#6E1535] text-white" : "bg-white border border-stone-200 text-stone-700"
                  }`}
                >
                  {c.nameAr}
                </button>
              ))}
            </div>

            {loadingCatalog ? (
              <div className="py-12 text-center text-sm text-stone-500">جاري تحميل المنتجات...</div>
            ) : filteredProducts.length === 0 ? (
              <div className="py-12 text-center text-sm text-stone-500 bg-white rounded-2xl border border-stone-200">
                لا توجد منتجات حالياً في هذا القسم.
              </div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
                {filteredProducts.map((p) => {
                  const sizes = Array.isArray(p.sizes) ? p.sizes : ["S", "M", "L", "XL"];
                  const img = p.variants?.[0]?.image || "";
                  const activeSize = selectedSizes[p.id] || sizes.find((s) => Number(p.stock?.[s] ?? 1) > 0) || sizes[0];
                  const isOutOfStock = sizes.every((s) => Number(p.stock?.[s] ?? 1) <= 0);
                  return (
                    <div key={p.id} className="bg-white rounded-2xl border border-stone-200 overflow-hidden flex flex-col">
                      <div className="aspect-[3/4] bg-stone-100 overflow-hidden">
                        {isSafeImageUrl(img) ? (
                          <img src={img} alt={p.nameAr} className="w-full h-full object-cover" />
                        ) : (
                          <div className="w-full h-full flex items-center justify-center text-stone-400 text-xs">HAIDY</div>
                        )}
                      </div>
                      <div className="p-4 flex-1 flex flex-col justify-between gap-3">
                        <div>
                          <h3 className="font-bold text-sm">{p.nameAr}</h3>
                          <p className="text-[#6E1535] font-bold text-sm mt-1">
                            {p.price} ج.م
                            {p.oldPrice ? <span className="text-stone-400 line-through text-xs mr-2">{p.oldPrice} ج.م</span> : null}
                          </p>
                        </div>
                        <div className="flex flex-wrap gap-1.5">
                          {sizes.map((sz) => {
                            const available = Number(p.stock?.[sz] ?? 1) > 0;
                            return (
                              <button
                                key={sz}
                                disabled={!available}
                                onClick={() => setSelectedSizes({ ...selectedSizes, [p.id]: sz })}
                                className={`px-2.5 py-1 rounded-lg text-xs font-bold border ${
                                  !available
                                    ? "opacity-40 line-through cursor-not-allowed bg-stone-100"
                                    : activeSize === sz
                                    ? "bg-[#6E1535] text-white border-[#6E1535]"
                                    : "bg-white text-stone-700 border-stone-300"
                                }`}
                              >
                                {sz}
                              </button>
                            );
                          })}
                        </div>
                        <button
                          disabled={isOutOfStock}
                          onClick={() => addToCart(p)}
                          className="w-full py-2.5 rounded-xl bg-[#6E1535] text-white text-xs font-bold disabled:opacity-40"
                        >
                          {isOutOfStock ? "نفدت الكمية" : "إضافة للسلة"}
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        )}
      </main>

      {cartOpen && (
        <div className="fixed inset-0 z-40 bg-black/50 flex justify-end" onClick={() => setCartOpen(false)}>
          <div className="w-full max-w-md bg-white h-full overflow-y-auto p-5 space-y-4" onClick={(e) => e.stopPropagation()}>
            <div className="flex justify-between items-center border-b pb-3">
              <h2 className="font-bold text-base text-[#6E1535]">سلة التسوق</h2>
              <button onClick={() => setCartOpen(false)} className="text-xs text-stone-500">إغلاق</button>
            </div>

            {checkoutStatus.success ? (
              <div className="p-4 rounded-2xl bg-emerald-50 text-emerald-900 space-y-2 text-sm">
                <p className="font-bold">تم تسجيل طلبك بنجاح!</p>
                <p>رقم الطلب: <strong>{checkoutStatus.success.id}</strong></p>
                <p>الإجمالي: {checkoutStatus.success.total} ج.م</p>
              </div>
            ) : (
              <>
                {cart.map((item, idx) => (
                  <div key={`${item.productId}-${item.size}`} className="flex justify-between items-center border-b pb-2 text-xs">
                    <div>
                      <p className="font-bold">{item.nameAr} ({item.size})</p>
                      <p className="text-stone-500">{item.price} ج.م × {item.qty}</p>
                    </div>
                    <button
                      onClick={() => setCart((prev) => prev.filter((_, i) => i !== idx))}
                      className="text-red-600 font-bold"
                    >
                      حذف
                    </button>
                  </div>
                ))}

                {cart.length > 0 && (
                  <form onSubmit={submitOrder} className="space-y-3 pt-2">
                    <div className="text-xs space-y-1 bg-stone-50 p-3 rounded-xl">
                      <div className="flex justify-between"><span>المجموع الفرعي</span><span>{subtotal} ج.م</span></div>
                      {discount > 0 && <div className="flex justify-between text-emerald-700"><span>الخصم</span><span>-{discount} ج.م</span></div>}
                      <div className="flex justify-between"><span>الشحن</span><span>{SHIPPING_FEE} ج.م</span></div>
                      <div className="flex justify-between font-bold text-sm pt-1 border-t"><span>الإجمالي</span><span>{total} ج.م</span></div>
                    </div>

                    <div className="flex gap-2">
                      <input
                        placeholder="كود الخصم"
                        value={checkoutForm.promoCode}
                        onChange={(e) => setCheckoutForm({ ...checkoutForm, promoCode: e.target.value })}
                        className="flex-1 px-3 py-2 rounded-xl border text-xs"
                      />
                      <button type="button" onClick={applyPromo} className="px-3 py-2 rounded-xl bg-stone-900 text-white text-xs font-bold">
                        تطبيق
                      </button>
                    </div>

                    <input placeholder="الاسم بالكامل" value={checkoutForm.customerName} onChange={(e) => setCheckoutForm({ ...checkoutForm, customerName: e.target.value })} className="w-full px-3 py-2 rounded-xl border text-xs" required />
                    <input placeholder="رقم الموبايل (01xxxxxxxxx)" value={checkoutForm.phone} onChange={(e) => setCheckoutForm({ ...checkoutForm, phone: e.target.value })} className="w-full px-3 py-2 rounded-xl border text-xs" required />
                    <input placeholder="المحافظة" value={checkoutForm.city} onChange={(e) => setCheckoutForm({ ...checkoutForm, city: e.target.value })} className="w-full px-3 py-2 rounded-xl border text-xs" required />
                    <textarea placeholder="العنوان بالتفصيل" value={checkoutForm.address} onChange={(e) => setCheckoutForm({ ...checkoutForm, address: e.target.value })} className="w-full px-3 py-2 rounded-xl border text-xs" rows={2} required />

                    <select
                      value={checkoutForm.paymentMethod}
                      onChange={(e) => setCheckoutForm({ ...checkoutForm, paymentMethod: e.target.value })}
                      className="w-full px-3 py-2 rounded-xl border text-xs"
                    >
                      <option value="MANUAL_TRANSFER">تحويل InstaPay (رفع إيصال)</option>
                      <option value="COD">الدفع عند الاستلام</option>
                    </select>

                    {checkoutForm.paymentMethod === "MANUAL_TRANSFER" && (
                      <div className="space-y-2">
                        <input
                          type="file"
                          accept="image/jpeg,image/png,image/webp"
                          onChange={(e) => setReceiptFile(e.target.files?.[0] || null)}
                          className="w-full text-xs"
                        />
                        <input
                          placeholder="رقم مرجع التحويل (اختياري)"
                          value={checkoutForm.paymentReference}
                          onChange={(e) => setCheckoutForm({ ...checkoutForm, paymentReference: e.target.value })}
                          className="w-full px-3 py-2 rounded-xl border text-xs"
                        />
                      </div>
                    )}

                    {checkoutStatus.error && <div className="p-2.5 rounded-xl bg-red-50 text-red-700 text-xs">{checkoutStatus.error}</div>}
                    <button
                      disabled={checkoutStatus.busy}
                      className="w-full py-2.5 rounded-xl bg-[#6E1535] text-white font-bold text-sm"
                    >
                      {checkoutStatus.busy ? "جاري تأكيد الطلب..." : "تأكيد الطلب"}
                    </button>
                  </form>
                )}
              </>
            )}
          </div>
        </div>
      )}
    </div>
  );
}

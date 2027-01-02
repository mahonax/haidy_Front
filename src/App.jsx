import React, { useEffect, useState, useMemo } from "react";
import { STORE_API_BASE, apiFetch, isSafeImageUrl } from "./api/client";
import AdminPanel from "./components/AdminPanel";


const SHIPPING_FEE = 100;

const DEFAULT_SLIDES = [
  {
    id: "slide-1",
    image:
      "https://images.unsplash.com/photo-1490481651871-ab68de25d43d?auto=format&fit=crop&w=1800&q=80",
    tagAr: "تشكيلة الربيع والصيف",
    tagEn: "SPRING / SUMMER CAPSULE",
    captionAr: "صُنعت لتُزهر أنوثتك",
    captionEn: "Crafted for Your Femininity to Bloom",
    subtitleAr:
      "تؤمن هايدي بأن لكل امرأة جمالها الخاص، وأن الأزياء ليست مجرد ملابس بل وسيلة للتعبير عن الشخصية والأنوثة بأسلوب متفرد.",
    subtitleEn:
      "Timeless silhouettes crafted in pure linen and flowing silk palettes.",
    buttonTextAr: "تسوقي التشكيلة الآن",
    buttonTextEn: "Shop Now",
  },
];

const DEFAULT_STORY = {
  headlineAr: "صُنعت لتُزهر أنوثتك",
  headlineEn: "Crafted for Your Femininity to Bloom",
  bodyAr:
    "تؤمن هايدي بأن لكل امرأة جمالها الخاص، وأن الأزياء ليست مجرد ملابس بل وسيلة للتعبير عن الشخصية والأنوثة بأسلوب متفرد.",
  bodyEn:
    "Haidy believes every woman has her own radiance — fashion is not merely clothing, but a signature expression of identity and grace.",
};

function HaidyLogo({ size = "md", light = false, lang = "ar" }) {
  const textColor = light ? "#F4ECE1" : "#6E1535";
  const accentColor = light ? "#E8D8C4" : "#6E1535";
  const scale =
    size === "lg" ? "scale-110" : size === "sm" ? "scale-95" : "scale-100";

  return (
    <span
      className={`inline-flex flex-col items-center justify-center leading-none select-none ${scale}`}
      style={{ color: textColor }}
    >
      <svg
        width={size === "lg" ? 28 : 20}
        height={size === "lg" ? 28 : 20}
        viewBox="0 0 64 64"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        className="mb-0.5"
        aria-hidden="true"
      >
        <path
          d="M32 6L46 16L42 33L32 40L22 33L18 16L32 6Z"
          stroke={accentColor}
          strokeWidth="3.2"
          strokeLinejoin="round"
        />
        <path
          d="M32 13L40 19L37 29L32 33L27 29L24 19L32 13Z"
          stroke={accentColor}
          strokeWidth="2.8"
          strokeLinejoin="round"
        />
        <path
          d="M32 19V33M25 22L32 27L39 22"
          stroke={accentColor}
          strokeWidth="2.5"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <path
          d="M32 40V56"
          stroke={accentColor}
          strokeWidth="3"
          strokeLinecap="round"
        />
        <path
          d="M32 47C24 47 19 43 17 38C23 38 28 41 32 47Z"
          stroke={accentColor}
          strokeWidth="2.6"
          strokeLinejoin="round"
        />
        <path
          d="M32 47C40 47 45 43 47 38C41 38 36 41 32 47Z"
          stroke={accentColor}
          strokeWidth="2.6"
          strokeLinejoin="round"
        />
      </svg>
      <span className="font-black text-sm tracking-widest leading-none">
        HAIDY
      </span>
      <span
        className="text-[9px] font-semibold tracking-normal opacity-85 mt-0.5"
        style={{ color: accentColor }}
      >
        {lang === "ar" ? "هايدي" : "Haidy"}
      </span>
    </span>
  );
}

export default function App() {
  const [lang, setLang] = useState("ar");
  const isRTL = lang === "ar";

  const [view, setView] = useState(() =>
    window.location.hash === "#haidy-admin" ? "admin" : "store"
  );
  const [categories, setCategories] = useState([
    { id: "all", nameAr: "الكل", nameEn: "All" },
  ]);
  const [products, setProducts] = useState([]);
  const [slides, setSlides] = useState(DEFAULT_SLIDES);
  const [activeSlide, setActiveSlide] = useState(0);
  const [story, setStory] = useState(DEFAULT_STORY);
  const [activeCategory, setActiveCategory] = useState("all");
  const [loadingCatalog, setLoadingCatalog] = useState(true);


  const [selectedSizes, setSelectedSizes] = useState({});
  const [selectedVariants, setSelectedVariants] = useState({});
  const [sizeGuideOpen, setSizeGuideOpen] = useState(false);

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
  const [checkoutStatus, setCheckoutStatus] = useState({
    busy: false,
    error: "",
    success: null,
  });

  const [trackForm, setTrackForm] = useState({ orderId: "", phoneLast4: "" });
  const [trackResult, setTrackResult] = useState({ error: "", order: null });
  const [menuOpen, setMenuOpen] = useState(false);

  useEffect(() => {
    document.documentElement.dir = isRTL ? "rtl" : "ltr";
    document.documentElement.lang = lang;
  }, [lang, isRTL]);

  async function fetchCatalog() {
    setLoadingCatalog(true);
    try {
      const data = await apiFetch(`${STORE_API_BASE}/catalog`);
      if (Array.isArray(data.categories) && data.categories.length > 0) {
        setCategories(data.categories);
      }
      setProducts(Array.isArray(data.products) ? data.products : []);
      if (Array.isArray(data.settings?.slides) && data.settings.slides.length > 0) {
        setSlides(data.settings.slides);
        setActiveSlide(0);
      }
      if (data.settings?.story && typeof data.settings.story === "object") {
        setStory({ ...DEFAULT_STORY, ...data.settings.story });
      }
    } catch {
      // Keep current state on transient network error
    } finally {
      setLoadingCatalog(false);
    }
  }

  useEffect(() => {
    fetchCatalog();
  }, []);

  useEffect(() => {
    if (slides.length <= 1) return;
    const timer = setInterval(() => {
      setActiveSlide((prev) => (prev + 1) % slides.length);
    }, 5500);
    return () => clearInterval(timer);
  }, [slides.length]);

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
    const size =
      selectedSizes[product.id] ||
      sizes.find((s) => Number(product.stock?.[s] ?? 1) > 0) ||
      sizes[0];
    if (Number(product.stock?.[size] ?? 1) <= 0) return;

    const variants = Array.isArray(product.variants) ? product.variants : [];
    const activeVariantId = selectedVariants[product.id];
    const variant =
      variants.find((v) => v.id === activeVariantId) || variants[0] || {};

    setCart((prev) => {
      const idx = prev.findIndex(
        (i) =>
          i.productId === product.id &&
          i.size === size &&
          i.variantId === (variant.id || "default")
      );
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
          nameEn: product.nameEn || product.nameAr,
          colorNameAr: variant.colorNameAr || "",
          colorNameEn: variant.colorNameEn || "",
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
          items: cart.map((i) => ({
            productId: i.productId,
            variantId: i.variantId,
            size: i.size,
            qty: i.qty,
          })),
        }),
      });

      if (
        checkoutForm.paymentMethod === "MANUAL_TRANSFER" &&
        receiptFile &&
        created.receiptUploadToken
      ) {
        const fd = new FormData();
        fd.append("receipt", receiptFile);
        await apiFetch(
          `${STORE_API_BASE}/orders/${encodeURIComponent(created.order.id)}/receipt`,
          {
            method: "POST",
            headers: { "x-receipt-token": created.receiptUploadToken },
            body: fd,
          }
        );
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

  const currentSlide = slides[activeSlide] || DEFAULT_SLIDES[0];

  return (
    <div className="min-h-screen flex flex-col">
      <div className="bg-[#6E1535] text-white text-center text-xs py-2 px-4">
        {isRTL
          ? "شحن ثابت 100 ج.م لجميع المحافظات — المعاينة قبل الاستلام"
          : "Flat 100 EGP shipping across Egypt — Inspect before receipt"}
      </div>

            <header className="sticky top-0 z-30 bg-[#FAF7F2]/95 backdrop-blur border-b border-stone-200">
        <div className="max-w-6xl mx-auto px-4 h-16 sm:h-20 flex items-center justify-between gap-3">
          <button
            type="button"
            onClick={() => {
              setView("store");
              setMenuOpen(false);
            }}
            className="hover:opacity-85 transition py-1"
            aria-label="HAIDY Home"
          >
            <HaidyLogo size="sm" light={false} lang={lang} />
          </button>

          <div className="flex items-center gap-2 sm:gap-3">
            <button
              type="button"
              onClick={() => setLang((prev) => (prev === "ar" ? "en" : "ar"))}
              className="px-2.5 py-1.5 rounded-full border border-stone-300 text-[#6E1535] bg-white hover:bg-stone-50 text-xs font-bold"
            >
              {isRTL ? "EN" : "عربي"}
            </button>

            <button
              type="button"
              onClick={() => setCartOpen(true)}
              className="px-3.5 py-2 rounded-full bg-[#6E1535] text-white text-xs font-bold"
            >
              {isRTL ? "السلة" : "Cart"} ({cart.reduce((s, i) => s + i.qty, 0)})
            </button>

            <div className="relative">
              <button
                type="button"
                onClick={() => setMenuOpen((prev) => !prev)}
                aria-label={isRTL ? "القائمة" : "Menu"}
                className="w-9 h-9 rounded-full border border-stone-300 bg-white text-[#6E1535] flex items-center justify-center hover:bg-stone-50 text-lg font-bold leading-none"
              >
                ⋮
              </button>

              {menuOpen && (
                <>
                  <div
                    className="fixed inset-0 z-40"
                    onClick={() => setMenuOpen(false)}
                  />
                  <div
                    className={`absolute top-11 z-50 w-44 rounded-2xl bg-white border border-stone-200 shadow-lg py-1.5 text-xs font-bold ${
                      isRTL ? "left-0" : "right-0"
                    }`}
                  >
                    <button
                      type="button"
                      onClick={() => {
                        setView("store");
                        setMenuOpen(false);
                      }}
                      className={`w-full text-start px-4 py-2.5 hover:bg-[#FAF7F2] ${
                        view === "store" ? "text-[#6E1535]" : "text-stone-700"
                      }`}
                    >
                      {isRTL ? "المتجر" : "Store"}
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setView("story");
                        setMenuOpen(false);
                      }}
                      className={`w-full text-start px-4 py-2.5 hover:bg-[#FAF7F2] ${
                        view === "story" ? "text-[#6E1535]" : "text-stone-700"
                      }`}
                    >
                      {isRTL ? "حكاية هايدي" : "Story"}
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setView("track");
                        setMenuOpen(false);
                      }}
                      className={`w-full text-start px-4 py-2.5 hover:bg-[#FAF7F2] ${
                        view === "track" ? "text-[#6E1535]" : "text-stone-700"
                      }`}
                    >
                      {isRTL ? "تتبع الطلب" : "Track Order"}
                    </button>
                    <div className="my-1 border-t border-stone-100" />
                    <button
                      type="button"
                      onClick={() => {
                        setView("admin");
                        setMenuOpen(false);
                      }}
                      className={`w-full text-start px-4 py-2.5 hover:bg-[#FAF7F2] ${
                        view === "admin" ? "text-[#6E1535]" : "text-stone-700"
                      }`}
                    >
                      {isRTL ? "الإدارة" : "Admin"}
                    </button>
                  </div>
                </>
              )}
            </div>
          </div>
        </div>
      </header>


      <main className="flex-1">
        {view === "admin" && (
          <AdminPanel
            onCatalogChanged={fetchCatalog}
            onClose={() => setView("store")}
          />
        )}

        {view === "story" && (
          <section className="max-w-4xl mx-auto px-4 py-14">
            <div className="bg-white rounded-3xl border border-stone-200 p-8 sm:p-12 space-y-5 text-center shadow-sm">
              <div className="flex justify-center">
                <HaidyLogo size="lg" light={false} lang={lang} />
              </div>
              <h1 className="text-2xl sm:text-3xl font-bold text-[#6E1535]">
                {isRTL ? story.headlineAr : story.headlineEn}
              </h1>
              <p className="text-stone-600 leading-relaxed text-sm sm:text-base max-w-2xl mx-auto">
                {isRTL ? story.bodyAr : story.bodyEn}
              </p>
              <button
                type="button"
                onClick={() => setView("store")}
                className="px-6 py-2.5 rounded-full bg-[#6E1535] text-white text-xs font-bold"
              >
                {isRTL ? "تصفحي التشكيلة" : "Explore Collection"}
              </button>
            </div>
          </section>
        )}

        {view === "track" && (
          <div className="max-w-lg mx-auto px-4 py-12 space-y-4">
            <h1 className="text-xl font-bold text-[#6E1535]">
              {isRTL ? "تتبع طلبك" : "Track Your Order"}
            </h1>
            <form
              onSubmit={handleTrack}
              className="bg-white p-5 rounded-2xl border border-stone-200 space-y-3"
            >
              <input
                placeholder={
                  isRTL ? "رقم الطلب (مثال: HD-12345)" : "Order ID (e.g. HD-12345)"
                }
                value={trackForm.orderId}
                onChange={(e) =>
                  setTrackForm({ ...trackForm, orderId: e.target.value })
                }
                className="w-full px-3 py-2.5 rounded-xl border text-sm"
                required
              />
              <input
                placeholder={
                  isRTL ? "آخر 4 أرقام من الموبايل" : "Last 4 phone digits"
                }
                maxLength={4}
                value={trackForm.phoneLast4}
                onChange={(e) =>
                  setTrackForm({ ...trackForm, phoneLast4: e.target.value })
                }
                className="w-full px-3 py-2.5 rounded-xl border text-sm"
                required
              />
              <button className="w-full py-2.5 rounded-xl bg-[#6E1535] text-white font-bold text-sm">
                {isRTL ? "بحث" : "Search"}
              </button>
            </form>
            {trackResult.error && (
              <div className="p-3 rounded-xl bg-red-50 text-red-700 text-xs">
                {trackResult.error}
              </div>
            )}
            {trackResult.order && (
              <div className="bg-white p-5 rounded-2xl border border-stone-200 space-y-2 text-sm">
                <p className="font-bold">
                  {isRTL ? "طلب" : "Order"} #{trackResult.order.id}
                </p>
                <p>
                  {isRTL ? "الحالة:" : "Status:"}{" "}
                  <span className="font-bold text-[#6E1535]">
                    {trackResult.order.status}
                  </span>
                </p>
                <p>
                  {isRTL ? "الإجمالي:" : "Total:"} {trackResult.order.total}{" "}
                  {isRTL ? "ج.م" : "EGP"}
                </p>
                <p>
                  {isRTL ? "الدفع:" : "Payment:"}{" "}
                  {trackResult.order.paymentChannel}
                </p>
              </div>
            )}
          </div>
        )}

        {view === "store" && (
          <div className="max-w-6xl mx-auto px-4 py-6 space-y-8">
            {currentSlide && isSafeImageUrl(currentSlide.image) && (
              <section className="relative rounded-3xl overflow-hidden border border-stone-200 bg-stone-900 min-h-[300px] sm:min-h-[420px] flex items-end">
                <img
                  src={currentSlide.image}
                  alt={isRTL ? currentSlide.captionAr : currentSlide.captionEn}
                  className="absolute inset-0 w-full h-full object-cover opacity-75"
                />
                <div className="relative z-10 w-full bg-gradient-to-t from-black/80 via-black/40 to-transparent p-6 sm:p-10 text-white space-y-2">
                  <span className="inline-block text-[11px] uppercase tracking-widest px-3 py-1 rounded-full bg-white/15 backdrop-blur">
                    {isRTL ? currentSlide.tagAr : currentSlide.tagEn}
                  </span>
                  <h1 className="text-2xl sm:text-4xl font-bold">
                    {isRTL ? currentSlide.captionAr : currentSlide.captionEn}
                  </h1>
                  <p className="text-xs sm:text-sm text-stone-200 max-w-xl">
                    {isRTL
                      ? currentSlide.subtitleAr
                      : currentSlide.subtitleEn}
                  </p>
                  <div className="pt-2 flex flex-wrap items-center gap-3">
                    <a
                      href="#catalog"
                      className="px-5 py-2.5 rounded-full bg-[#FAF7F2] text-[#6E1535] text-xs font-bold"
                    >
                      {isRTL
                        ? currentSlide.buttonTextAr || "تسوقي الآن"
                        : currentSlide.buttonTextEn || "Shop Now"}
                    </a>
                    <button
                      type="button"
                      onClick={() => setSizeGuideOpen(true)}
                      className="px-4 py-2.5 rounded-full border border-white/50 text-white text-xs font-bold hover:bg-white/10"
                    >
                      {isRTL ? "دليل المقاسات" : "Size Guide"}
                    </button>
                  </div>
                  {slides.length > 1 && (
                    <div className="flex gap-2 pt-3">
                      {slides.map((s, idx) => (
                        <button
                          key={s.id || idx}
                          type="button"
                          onClick={() => setActiveSlide(idx)}
                          aria-label={`Slide ${idx + 1}`}
                          className={`h-2 rounded-full transition-all ${
                            idx === activeSlide
                              ? "w-7 bg-white"
                              : "w-2 bg-white/45"
                          }`}
                        />
                      ))}
                    </div>
                  )}
                </div>
              </section>
            )}

            <div id="catalog" className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex flex-wrap gap-2">
                {categories.map((c) => (
                  <button
                    key={c.id}
                    type="button"
                    onClick={() => setActiveCategory(c.id)}
                    className={`px-4 py-2 rounded-full text-xs font-bold ${
                      activeCategory === c.id
                        ? "bg-[#6E1535] text-white"
                        : "bg-white border border-stone-200 text-stone-700"
                    }`}
                  >
                    {isRTL ? c.nameAr : c.nameEn || c.nameAr}
                  </button>
                ))}
              </div>
              <button
                type="button"
                onClick={() => setSizeGuideOpen(true)}
                className="text-xs font-bold text-[#6E1535] underline underline-offset-4"
              >
                {isRTL ? "دليل المقاسات" : "Size Guide"}
              </button>
            </div>

            {loadingCatalog ? (
              <div className="py-12 text-center text-sm text-stone-500">
                {isRTL ? "جاري تحميل المنتجات..." : "Loading products..."}
              </div>
            ) : filteredProducts.length === 0 ? (
              <div className="py-12 text-center text-sm text-stone-500 bg-white rounded-2xl border border-stone-200">
                {isRTL
                  ? "لا توجد منتجات حالياً في هذا القسم."
                  : "No products in this category right now."}
              </div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
                {filteredProducts.map((p) => {
                  const sizes = Array.isArray(p.sizes)
                    ? p.sizes
                    : ["S", "M", "L", "XL"];
                  const variants = Array.isArray(p.variants) ? p.variants : [];
                  const activeVariant =
                    variants.find((v) => v.id === selectedVariants[p.id]) ||
                    variants[0] ||
                    {};
                  const img = activeVariant.image || "";
                  const activeSize =
                    selectedSizes[p.id] ||
                    sizes.find((s) => Number(p.stock?.[s] ?? 1) > 0) ||
                    sizes[0];
                  const isOutOfStock = sizes.every(
                    (s) => Number(p.stock?.[s] ?? 1) <= 0
                  );

                  return (
                    <div
                      key={p.id}
                      className="bg-white rounded-2xl border border-stone-200 overflow-hidden flex flex-col"
                    >
                      <div className="aspect-[3/4] bg-stone-100 overflow-hidden">
                        {isSafeImageUrl(img) ? (
                          <img
                            src={img}
                            alt={isRTL ? p.nameAr : p.nameEn || p.nameAr}
                            className="w-full h-full object-cover"
                          />
                        ) : (
                          <div className="w-full h-full flex items-center justify-center text-stone-400 text-xs">
                            HAIDY
                          </div>
                        )}
                      </div>
                      <div className="p-4 flex-1 flex flex-col justify-between gap-3">
                        <div>
                          <h3 className="font-bold text-sm">
                            {isRTL ? p.nameAr : p.nameEn || p.nameAr}
                          </h3>
                          <p className="text-[#6E1535] font-bold text-sm mt-1">
                            {p.price} {isRTL ? "ج.م" : "EGP"}
                            {p.oldPrice ? (
                              <span className="text-stone-400 line-through text-xs mx-2">
                                {p.oldPrice} {isRTL ? "ج.م" : "EGP"}
                              </span>
                            ) : null}
                          </p>
                        </div>

                        {variants.length > 1 && (
                          <div className="flex items-center gap-2">
                            {variants.map((v) => (
                              <button
                                key={v.id}
                                type="button"
                                title={
                                  isRTL
                                    ? v.colorNameAr
                                    : v.colorNameEn || v.colorNameAr
                                }
                                onClick={() =>
                                  setSelectedVariants({
                                    ...selectedVariants,
                                    [p.id]: v.id,
                                  })
                                }
                                className={`w-5 h-5 rounded-full border ${
                                  activeVariant.id === v.id
                                    ? "ring-2 ring-[#6E1535] ring-offset-1"
                                    : "border-stone-300"
                                }`}
                                style={{ backgroundColor: v.colorHex || "#6E1535" }}
                              />
                            ))}
                          </div>
                        )}

                        <div className="flex flex-wrap gap-1.5">
                          {sizes.map((sz) => {
                            const available = Number(p.stock?.[sz] ?? 1) > 0;
                            return (
                              <button
                                key={sz}
                                type="button"
                                disabled={!available}
                                onClick={() =>
                                  setSelectedSizes({
                                    ...selectedSizes,
                                    [p.id]: sz,
                                  })
                                }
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
                          type="button"
                          disabled={isOutOfStock}
                          onClick={() => addToCart(p)}
                          className="w-full py-2.5 rounded-xl bg-[#6E1535] text-white text-xs font-bold disabled:opacity-40"
                        >
                          {isOutOfStock
                            ? isRTL
                              ? "نفدت الكمية"
                              : "Out of Stock"
                            : isRTL
                            ? "إضافة للسلة"
                            : "Add to Cart"}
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

      {sizeGuideOpen && (
        <div
          className="fixed inset-0 z-50 bg-black/60 flex items-center justify-center p-4"
          onClick={() => setSizeGuideOpen(false)}
        >
          <div
            className="bg-white rounded-2xl p-6 max-w-md w-full space-y-4"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex justify-between items-center border-b pb-2">
              <h3 className="font-bold text-sm text-[#6E1535]">
                {isRTL ? "دليل المقاسات (سم)" : "Size Guide (cm)"}
              </h3>
              <button
                type="button"
                onClick={() => setSizeGuideOpen(false)}
                className="text-xs text-stone-500"
              >
                {isRTL ? "إغلاق" : "Close"}
              </button>
            </div>
            <table className="w-full text-xs text-center border-collapse">
              <thead>
                <tr className="bg-stone-100 text-stone-700">
                  <th className="p-2 border">{isRTL ? "المقاس" : "Size"}</th>
                  <th className="p-2 border">{isRTL ? "الصدر" : "Bust"}</th>
                  <th className="p-2 border">{isRTL ? "الخصر" : "Waist"}</th>
                  <th className="p-2 border">{isRTL ? "الأرداف" : "Hips"}</th>
                </tr>
              </thead>
              <tbody>
                <tr>
                  <td className="p-2 border font-bold">S</td>
                  <td className="p-2 border">84-88</td>
                  <td className="p-2 border">66-70</td>
                  <td className="p-2 border">92-96</td>
                </tr>
                <tr>
                  <td className="p-2 border font-bold">M</td>
                  <td className="p-2 border">89-93</td>
                  <td className="p-2 border">71-75</td>
                  <td className="p-2 border">97-101</td>
                </tr>
                <tr>
                  <td className="p-2 border font-bold">L</td>
                  <td className="p-2 border">94-98</td>
                  <td className="p-2 border">76-80</td>
                  <td className="p-2 border">102-106</td>
                </tr>
                <tr>
                  <td className="p-2 border font-bold">XL</td>
                  <td className="p-2 border">99-104</td>
                  <td className="p-2 border">81-86</td>
                  <td className="p-2 border">107-112</td>
                </tr>
              </tbody>
            </table>
          </div>
        </div>
      )}

      {cartOpen && (
        <div
          className="fixed inset-0 z-40 bg-black/50 flex justify-end"
          onClick={() => setCartOpen(false)}
        >
          <div
            className="w-full max-w-md bg-white h-full overflow-y-auto p-5 space-y-4"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex justify-between items-center border-b pb-3">
              <h2 className="font-bold text-base text-[#6E1535]">
                {isRTL ? "سلة التسوق" : "Shopping Cart"}
              </h2>
              <button
                type="button"
                onClick={() => setCartOpen(false)}
                className="text-xs text-stone-500"
              >
                {isRTL ? "إغلاق" : "Close"}
              </button>
            </div>

            {checkoutStatus.success ? (
              <div className="p-4 rounded-2xl bg-emerald-50 text-emerald-900 space-y-2 text-sm">
                <p className="font-bold">
                  {isRTL
                    ? "تم تسجيل طلبك بنجاح!"
                    : "Order placed successfully!"}
                </p>
                <p>
                  {isRTL ? "رقم الطلب:" : "Order ID:"}{" "}
                  <strong>{checkoutStatus.success.id}</strong>
                </p>
                <p>
                  {isRTL ? "الإجمالي:" : "Total:"} {checkoutStatus.success.total}{" "}
                  {isRTL ? "ج.م" : "EGP"}
                </p>
              </div>
            ) : (
              <>
                {cart.map((item, idx) => (
                  <div
                    key={`${item.productId}-${item.variantId}-${item.size}`}
                    className="flex justify-between items-center border-b pb-2 text-xs"
                  >
                    <div>
                      <p className="font-bold">
                        {isRTL ? item.nameAr : item.nameEn || item.nameAr} (
                        {item.size})
                      </p>
                      <p className="text-stone-500">
                        {item.price} {isRTL ? "ج.م" : "EGP"} × {item.qty}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() =>
                        setCart((prev) => prev.filter((_, i) => i !== idx))
                      }
                      className="text-red-600 font-bold"
                    >
                      {isRTL ? "حذف" : "Remove"}
                    </button>
                  </div>
                ))}

                {cart.length > 0 && (
                  <form onSubmit={submitOrder} className="space-y-3 pt-2">
                    <div className="text-xs space-y-1 bg-stone-50 p-3 rounded-xl">
                      <div className="flex justify-between">
                        <span>{isRTL ? "المجموع الفرعي" : "Subtotal"}</span>
                        <span>
                          {subtotal} {isRTL ? "ج.م" : "EGP"}
                        </span>
                      </div>
                      {discount > 0 && (
                        <div className="flex justify-between text-emerald-700">
                          <span>{isRTL ? "الخصم" : "Discount"}</span>
                          <span>
                            -{discount} {isRTL ? "ج.م" : "EGP"}
                          </span>
                        </div>
                      )}
                      <div className="flex justify-between">
                        <span>{isRTL ? "الشحن" : "Shipping"}</span>
                        <span>
                          {SHIPPING_FEE} {isRTL ? "ج.م" : "EGP"}
                        </span>
                      </div>
                      <div className="flex justify-between font-bold text-sm pt-1 border-t">
                        <span>{isRTL ? "الإجمالي" : "Total"}</span>
                        <span>
                          {total} {isRTL ? "ج.م" : "EGP"}
                        </span>
                      </div>
                    </div>

                    <div className="flex gap-2">
                      <input
                        placeholder={isRTL ? "كود الخصم" : "Promo code"}
                        value={checkoutForm.promoCode}
                        onChange={(e) =>
                          setCheckoutForm({
                            ...checkoutForm,
                            promoCode: e.target.value,
                          })
                        }
                        className="flex-1 px-3 py-2 rounded-xl border text-xs"
                      />
                      <button
                        type="button"
                        onClick={applyPromo}
                        className="px-3 py-2 rounded-xl bg-stone-900 text-white text-xs font-bold"
                      >
                        {isRTL ? "تطبيق" : "Apply"}
                      </button>
                    </div>

                    <input
                      placeholder={isRTL ? "الاسم بالكامل" : "Full name"}
                      value={checkoutForm.customerName}
                      onChange={(e) =>
                        setCheckoutForm({
                          ...checkoutForm,
                          customerName: e.target.value,
                        })
                      }
                      className="w-full px-3 py-2 rounded-xl border text-xs"
                      required
                    />
                    <input
                      placeholder={
                        isRTL ? "رقم الموبايل (01xxxxxxxxx)" : "Phone (01xxxxxxxxx)"
                      }
                      value={checkoutForm.phone}
                      onChange={(e) =>
                        setCheckoutForm({
                          ...checkoutForm,
                          phone: e.target.value,
                        })
                      }
                      className="w-full px-3 py-2 rounded-xl border text-xs"
                      required
                    />
                    <input
                      placeholder={isRTL ? "المحافظة" : "City"}
                      value={checkoutForm.city}
                      onChange={(e) =>
                        setCheckoutForm({ ...checkoutForm, city: e.target.value })
                      }
                      className="w-full px-3 py-2 rounded-xl border text-xs"
                      required
                    />
                    <textarea
                      placeholder={isRTL ? "العنوان بالتفصيل" : "Full address"}
                      value={checkoutForm.address}
                      onChange={(e) =>
                        setCheckoutForm({
                          ...checkoutForm,
                          address: e.target.value,
                        })
                      }
                      className="w-full px-3 py-2 rounded-xl border text-xs"
                      rows={2}
                      required
                    />

                    <select
                      value={checkoutForm.paymentMethod}
                      onChange={(e) =>
                        setCheckoutForm({
                          ...checkoutForm,
                          paymentMethod: e.target.value,
                        })
                      }
                      className="w-full px-3 py-2 rounded-xl border text-xs"
                    >
                      <option value="MANUAL_TRANSFER">
                        {isRTL
                          ? "تحويل InstaPay (رفع إيصال)"
                          : "InstaPay Transfer (Upload Receipt)"}
                      </option>
                      <option value="COD">
                        {isRTL ? "الدفع عند الاستلام" : "Cash on Delivery"}
                      </option>
                    </select>

                    {checkoutForm.paymentMethod === "MANUAL_TRANSFER" && (
                      <div className="space-y-2">
                        <input
                          type="file"
                          accept="image/jpeg,image/png,image/webp"
                          onChange={(e) =>
                            setReceiptFile(e.target.files?.[0] || null)
                          }
                          className="w-full text-xs"
                        />
                        <input
                          placeholder={
                            isRTL
                              ? "رقم مرجع التحويل (اختياري)"
                              : "Transfer reference (optional)"
                          }
                          value={checkoutForm.paymentReference}
                          onChange={(e) =>
                            setCheckoutForm({
                              ...checkoutForm,
                              paymentReference: e.target.value,
                            })
                          }
                          className="w-full px-3 py-2 rounded-xl border text-xs"
                        />
                      </div>
                    )}

                    {checkoutStatus.error && (
                      <div className="p-2.5 rounded-xl bg-red-50 text-red-700 text-xs">
                        {checkoutStatus.error}
                      </div>
                    )}
                    <button
                      disabled={checkoutStatus.busy}
                      className="w-full py-2.5 rounded-xl bg-[#6E1535] text-white font-bold text-sm"
                    >
                      {checkoutStatus.busy
                        ? isRTL
                          ? "جاري تأكيد الطلب..."
                          : "Placing order..."
                        : isRTL
                        ? "تأكيد الطلب"
                        : "Place Order"}
                    </button>
                  </form>
                )}
              </>
            )}
          </div>
        </div>
      )}

      <footer className="bg-[#6E1535] text-[#F4ECE1] mt-16">
        <div className="max-w-6xl mx-auto px-4 py-10 flex flex-col sm:flex-row items-center justify-between gap-6">
          <HaidyLogo size="md" light={true} lang={lang} />
          <div className="flex flex-wrap justify-center gap-5 text-xs">
            <button
              type="button"
              onClick={() => setView("store")}
              className="hover:underline"
            >
              {isRTL ? "المتجر" : "Store"}
            </button>
            <button
              type="button"
              onClick={() => setView("story")}
              className="hover:underline"
            >
              {isRTL ? "حكاية هايدي" : "Our Story"}
            </button>
            <button
              type="button"
              onClick={() => setView("track")}
              className="hover:underline"
            >
              {isRTL ? "تتبع الطلب" : "Track Order"}
            </button>
            <button
              type="button"
              onClick={() => setSizeGuideOpen(true)}
              className="hover:underline"
            >
              {isRTL ? "دليل المقاسات" : "Size Guide"}
            </button>
          </div>
          <p className="text-[11px] text-[#E8D8C4]/80">
            © {new Date().getFullYear()} HAIDY.{" "}
            {isRTL ? "جميع الحقوق محفوظة" : "All rights reserved."}
          </p>
        </div>
      </footer>

      <a
        href="https://wa.me"
        target="_blank"
        rel="noreferrer"
        aria-label={isRTL ? "خدمة العملاء واتساب" : "WhatsApp Support"}
        className="fixed bottom-4 left-4 z-50 inline-flex items-center gap-2 px-4 py-2 rounded-full bg-[#6E1535] text-white border border-[#D4AF37]/50 text-xs font-bold shadow-lg hover:bg-[#571029] transition"
      >
        <span>{isRTL ? "خدمة العملاء واتساب" : "WhatsApp Support"}</span>
        <span dir="ltr">01228035345</span>
      </a>
    </div>
  );
}


import React, { useEffect, useState, useCallback } from "react";
import {
  ADMIN_API_BASE,
  apiFetch,
  isSafeImageUrl,
  resolveMediaUrl,
  setCsrfToken,
  uploadAdminImage,
} from "../api/client";

const STATUSES = [
  "Pending Payment Verification",
  "Payment Verified",
  "Order Confirmed",
  "Shipped",
  "Delivered",
];

export default function AdminPanel({ onCatalogChanged, onClose }) {
  const [auth, setAuth] = useState({ checked: false, loggedIn: false, username: "" });
  const [loginForm, setLoginForm] = useState({ username: "", password: "" });
  const [tab, setTab] = useState("orders");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [uploadingImage, setUploadingImage] = useState(false);


  const [stats, setStats] = useState(null);
  const [orders, setOrders] = useState([]);
  const [products, setProducts] = useState([]);
  const [categories, setCategories] = useState([]);
  const [promos, setPromos] = useState([]);
  const [logs, setLogs] = useState([]);

  const [receiptUrl, setReceiptUrl] = useState("");
  const [receiptOrderId, setReceiptOrderId] = useState("");

  const [newProduct, setNewProduct] = useState({
    category: "dresses",
    nameAr: "",
    nameEn: "",
    price: "",
    oldPrice: "",
    image: "",
    colorNameAr: "نبيتي",
    colorHex: "#6E1535",
  });
  const [newPromo, setNewPromo] = useState({ code: "", creator: "", type: "percent", value: "10" });
  const [newCategory, setNewCategory] = useState({ nameAr: "", nameEn: "" });
  const [editingPrice, setEditingPrice] = useState({});

  const loadAll = useCallback(async () => {
    const [sRes, oRes, pRes, cRes, prRes, lRes] = await Promise.all([
      apiFetch(`${ADMIN_API_BASE}/stats`, {}, { admin: true }),
      apiFetch(`${ADMIN_API_BASE}/orders`, {}, { admin: true }),
      apiFetch(`${ADMIN_API_BASE}/products`, {}, { admin: true }),
      apiFetch(`${ADMIN_API_BASE}/categories`, {}, { admin: true }),
      apiFetch(`${ADMIN_API_BASE}/promos`, {}, { admin: true }),
      apiFetch(`${ADMIN_API_BASE}/audit-logs`, {}, { admin: true }),
    ]);
    setStats(sRes.stats);
    setOrders(oRes.orders || []);
    setProducts(pRes.products || []);
    setCategories(cRes.categories || []);
    setPromos(prRes.promos || []);
    setLogs(lRes.logs || []);
  }, []);

  useEffect(() => {
    (async () => {
      try {
        const s = await apiFetch(`${ADMIN_API_BASE}/session`, {}, { admin: true });
        if (s.authenticated) {
          setCsrfToken(s.csrfToken);
          setAuth({ checked: true, loggedIn: true, username: s.username });
          await loadAll();
          return;
        }
      } catch {
        // Not logged in
      }
      setAuth({ checked: true, loggedIn: false, username: "" });
    })();
  }, [loadAll]);

  useEffect(() => {
    return () => {
      if (receiptUrl) URL.revokeObjectURL(receiptUrl);
    };
  }, [receiptUrl]);

  async function handleLogin(e) {
    e.preventDefault();
    setError("");
    setBusy(true);
    try {
      const data = await apiFetch(
        `${ADMIN_API_BASE}/login`,
        { method: "POST", body: JSON.stringify(loginForm) },
        { admin: true }
      );
      setCsrfToken(data.csrfToken);
      setAuth({ checked: true, loggedIn: true, username: data.username });
      await loadAll();
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  }

  async function handleLogout() {
    try {
      await apiFetch(`${ADMIN_API_BASE}/logout`, { method: "POST" }, { admin: true });
    } catch {}
    setCsrfToken("");
    setAuth({ checked: true, loggedIn: false, username: "" });
  }

  async function openReceipt(orderId) {
    setError("");
    try {
      if (receiptUrl) URL.revokeObjectURL(receiptUrl);
      const blob = await apiFetch(
        `${ADMIN_API_BASE}/orders/${encodeURIComponent(orderId)}/receipt`,
        { responseType: "blob" },
        { admin: true }
      );
      setReceiptUrl(URL.createObjectURL(blob));
      setReceiptOrderId(orderId);
    } catch (err) {
      setError(err.message);
    }
  }

  async function updateOrderStatus(orderId, status) {
    await apiFetch(
      `${ADMIN_API_BASE}/orders/${encodeURIComponent(orderId)}/status`,
      { method: "PATCH", body: JSON.stringify({ status }) },
      { admin: true }
    );
    await loadAll();
  }

  async function verifyPayment(orderId, paymentVerified) {
    await apiFetch(
      `${ADMIN_API_BASE}/orders/${encodeURIComponent(orderId)}/verify-payment`,
      { method: "PATCH", body: JSON.stringify({ paymentVerified }) },
      { admin: true }
    );
    await loadAll();
  }

  async function saveOrderNote(orderId, note) {
    await apiFetch(
      `${ADMIN_API_BASE}/orders/${encodeURIComponent(orderId)}/note`,
      { method: "PATCH", body: JSON.stringify({ note }) },
      { admin: true }
    );
    await loadAll();
  }

    async function handleUploadProductImage(file) {
    if (!file) return;
    setError("");
    setUploadingImage(true);
    try {
      const uploaded = await uploadAdminImage(file);
      if (!uploaded?.url || !isSafeImageUrl(uploaded.url)) {
        throw new Error("رابط الصورة المرفوعة غير صالح.");
      }
      setNewProduct((prev) => ({ ...prev, image: uploaded.url }));
    } catch (err) {
      setError(err.message || "تعذر رفع الصورة.");
    } finally {
      setUploadingImage(false);
    }
  }

  async function handleAddProduct(e) {
    e.preventDefault();
    setError("");
    try {
      await apiFetch(
        `${ADMIN_API_BASE}/products`,
        {
          method: "POST",
          body: JSON.stringify({
            category: newProduct.category,
            nameAr: newProduct.nameAr,
            nameEn: newProduct.nameEn || newProduct.nameAr,
            price: Number(newProduct.price),
            oldPrice: newProduct.oldPrice ? Number(newProduct.oldPrice) : null,
            sizes: ["S", "M", "L", "XL"],
            stock: { S: 10, M: 10, L: 10, XL: 10 },
            variants: [
              {
                id: "v1",
                colorNameAr: newProduct.colorNameAr,
                colorNameEn: newProduct.colorNameAr,
                colorHex: newProduct.colorHex,
                image: newProduct.image,
              },
            ],
          }),
        },
        { admin: true }
      );


  async function handleAddProduct(e) {
    e.preventDefault();
    setError("");
    try {
      await apiFetch(
        `${ADMIN_API_BASE}/products`,
        {
          method: "POST",
          body: JSON.stringify({
            category: newProduct.category,
            nameAr: newProduct.nameAr,
            nameEn: newProduct.nameEn || newProduct.nameAr,
            price: Number(newProduct.price),
            oldPrice: newProduct.oldPrice ? Number(newProduct.oldPrice) : null,
            sizes: ["S", "M", "L", "XL"],
            stock: { S: 10, M: 10, L: 10, XL: 10 },
            variants: [
              {
                id: "v1",
                colorNameAr: newProduct.colorNameAr,
                colorNameEn: newProduct.colorNameAr,
                colorHex: newProduct.colorHex,
                image: newProduct.image,
              },
            ],
          }),
        },
        { admin: true }
      );
      setNewProduct({ ...newProduct, nameAr: "", nameEn: "", price: "", oldPrice: "", image: "" });
      await loadAll();
      onCatalogChanged?.();
    } catch (err) {
      setError(err.message);
    }
  }
  

  async function handleUpdateProductPrice(id) {
    const val = Number(editingPrice[id]);
    if (!val || val <= 0) return;
    await apiFetch(
      `${ADMIN_API_BASE}/products/${encodeURIComponent(id)}`,
      { method: "PATCH", body: JSON.stringify({ price: val }) },
      { admin: true }
    );
    await loadAll();
    onCatalogChanged?.();
  }

  async function handleDeleteProduct(id) {
    await apiFetch(`${ADMIN_API_BASE}/products/${encodeURIComponent(id)}`, { method: "DELETE" }, { admin: true });
    await loadAll();
    onCatalogChanged?.();
  }

  async function handleAddPromo(e) {
    e.preventDefault();
    setError("");
    try {
      await apiFetch(
        `${ADMIN_API_BASE}/promos`,
        {
          method: "POST",
          body: JSON.stringify({
            code: newPromo.code,
            creator: newPromo.creator,
            type: newPromo.type,
            value: Number(newPromo.value),
          }),
        },
        { admin: true }
      );
      setNewPromo({ code: "", creator: "", type: "percent", value: "10" });
      await loadAll();
    } catch (err) {
      setError(err.message);
    }
  }

  async function handleTogglePromo(id) {
    await apiFetch(`${ADMIN_API_BASE}/promos/${encodeURIComponent(id)}/toggle`, { method: "PATCH" }, { admin: true });
    await loadAll();
  }

  async function handleAddCategory(e) {
    e.preventDefault();
    if (!newCategory.nameAr.trim()) return;
    await apiFetch(
      `${ADMIN_API_BASE}/categories`,
      { method: "POST", body: JSON.stringify(newCategory) },
      { admin: true }
    );
    setNewCategory({ nameAr: "", nameEn: "" });
    await loadAll();
    onCatalogChanged?.();
  }

  if (!auth.checked) {
    return <div className="p-8 text-center text-sm text-stone-500">جاري التحقق من الجلسة...</div>;
  }

  if (!auth.loggedIn) {
    return (
      <div className="max-w-md mx-auto my-12 bg-white border border-stone-200 rounded-2xl p-6 shadow-sm">
        <div className="flex justify-between items-center mb-4">
          <h2 className="text-lg font-bold text-[#6E1535]">لوحة تحكم الإدارة</h2>
          <button onClick={onClose} className="text-xs text-stone-500 hover:underline">العودة للمتجر</button>
        </div>
        {error && <div className="mb-3 p-2.5 rounded-lg bg-red-50 text-red-700 text-xs">{error}</div>}
        <form onSubmit={handleLogin} className="space-y-3">
          <input
            type="text"
            placeholder="اسم المستخدم"
            value={loginForm.username}
            onChange={(e) => setLoginForm({ ...loginForm, username: e.target.value })}
            className="w-full px-3 py-2.5 rounded-xl border border-stone-300 text-sm"
            required
          />
          <input
            type="password"
            placeholder="كلمة المرور"
            value={loginForm.password}
            onChange={(e) => setLoginForm({ ...loginForm, password: e.target.value })}
            className="w-full px-3 py-2.5 rounded-xl border border-stone-300 text-sm"
            required
          />
          <button
            disabled={busy}
            className="w-full py-2.5 rounded-xl bg-[#6E1535] text-white font-bold text-sm"
          >
            {busy ? "جاري الدخول..." : "تسجيل الدخول"}
          </button>
        </form>
      </div>
    );
  }

  return (
    <div className="max-w-6xl mx-auto px-4 py-6 space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3 bg-white p-4 rounded-2xl border border-stone-200">
        <div>
          <h2 className="text-lg font-bold text-[#6E1535]">لوحة الإدارة — {auth.username}</h2>
          <p className="text-xs text-stone-500">إدارة الطلبات، المخزون، الأكواد وسجل العمليات</p>
        </div>
        <div className="flex items-center gap-2">
          <a
            href={`${ADMIN_API_BASE}/orders/export`}
            className="px-3.5 py-2 rounded-xl bg-emerald-700 text-white text-xs font-bold"
          >
            تصدير CSV للشحن
          </a>
          <button onClick={loadAll} className="px-3.5 py-2 rounded-xl border border-stone-300 text-xs font-semibold">
            تحديث
          </button>
          <button onClick={onClose} className="px-3.5 py-2 rounded-xl border border-stone-300 text-xs font-semibold">
            المتجر
          </button>
          <button onClick={handleLogout} className="px-3.5 py-2 rounded-xl bg-stone-900 text-white text-xs font-bold">
            خروج
          </button>
        </div>
      </div>

      {error && <div className="p-3 rounded-xl bg-red-50 text-red-700 text-xs">{error}</div>}

      {stats && (
        <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
          <div className="bg-white p-4 rounded-2xl border border-stone-200">
            <p className="text-xs text-stone-500">إجمالي الطلبات</p>
            <p className="text-2xl font-bold mt-1">{stats.totalOrders}</p>
          </div>
          <div className="bg-white p-4 rounded-2xl border border-stone-200">
            <p className="text-xs text-stone-500">بانتظار مراجعة الدفع</p>
            <p className="text-2xl font-bold text-amber-700 mt-1">{stats.pendingVerification}</p>
          </div>
          <div className="bg-white p-4 rounded-2xl border border-stone-200">
            <p className="text-xs text-stone-500">المبيعات المؤكدة</p>
            <p className="text-2xl font-bold text-emerald-700 mt-1">{stats.confirmedRevenue} ج.م</p>
          </div>
          <div className="bg-white p-4 rounded-2xl border border-stone-200">
            <p className="text-xs text-stone-500">طلبات آخر 24 ساعة</p>
            <p className="text-2xl font-bold mt-1">{stats.todayOrders}</p>
          </div>
        </div>
      )}

      <div className="flex flex-wrap gap-2">
        {[
          ["orders", "الطلبات"],
          ["products", "المنتجات والمخزون"],
          ["promos", "أكواد الخصم"],
          ["categories", "الأقسام"],
          ["logs", "سجل العمليات"],
        ].map(([k, label]) => (
          <button
            key={k}
            onClick={() => setTab(k)}
            className={`px-4 py-2 rounded-xl text-xs font-bold ${
              tab === k ? "bg-[#6E1535] text-white" : "bg-white border border-stone-200 text-stone-700"
            }`}
          >
            {label}
          </button>
        ))}
      </div>

      {tab === "orders" && (
        <div className="space-y-3">
          {orders.map((o) => (
            <div key={o.id} className="bg-white p-4 rounded-2xl border border-stone-200 space-y-2">
              <div className="flex flex-wrap justify-between gap-2">
                <div>
                  <span className="font-bold text-sm">#{o.id}</span>
                  <span className="mx-2 text-stone-300">|</span>
                  <span className="text-sm">{o.customerName} ({o.city})</span>
                  <span className="mx-2 text-stone-300">|</span>
                  <span className="text-xs text-stone-500">{o.createdAt}</span>
                </div>
                <div className="font-bold text-sm text-[#6E1535]">{o.total} ج.م</div>
              </div>
              <p className="text-xs text-stone-600">{o.address} — {o.paymentChannel} — آخر 4 أرقام: {o.phoneLast4}</p>
              <div className="flex flex-wrap items-center gap-2 pt-1">
                <select
                  value={o.status}
                  onChange={(e) => updateOrderStatus(o.id, e.target.value)}
                  className="px-2.5 py-1.5 rounded-lg border border-stone-300 text-xs"
                >
                  {STATUSES.map((st) => <option key={st} value={st}>{st}</option>)}
                </select>
                {o.hasReceipt && (
                  <button
                    onClick={() => openReceipt(o.id)}
                    className="px-3 py-1.5 rounded-lg bg-amber-100 text-amber-900 text-xs font-bold"
                  >
                    معاينة الإيصال
                  </button>
                )}
                <button
                  onClick={() => verifyPayment(o.id, !o.paymentVerified)}
                  className={`px-3 py-1.5 rounded-lg text-xs font-bold ${
                    o.paymentVerified ? "bg-emerald-100 text-emerald-800" : "bg-stone-100 text-stone-700"
                  }`}
                >
                  {o.paymentVerified ? "الدفع مؤكد ✓" : "تأكيد الدفع"}
                </button>
              </div>
              <div className="flex gap-2 pt-1">
                <input
                  type="text"
                  defaultValue={o.adminNote}
                  placeholder="ملاحظة داخلية للأدمن..."
                  onBlur={(e) => {
                    if (e.target.value !== o.adminNote) saveOrderNote(o.id, e.target.value);
                  }}
                  className="flex-1 px-3 py-1.5 rounded-lg border border-stone-200 text-xs"
                />
              </div>
            </div>
          ))}
        </div>
      )}

{tab === "products" && (
        <div className="space-y-4">
          <form onSubmit={handleAddProduct} className="bg-white p-4 rounded-2xl border border-stone-200 grid grid-cols-1 md:grid-cols-3 gap-3">
            <input placeholder="اسم المنتج (عربي)" value={newProduct.nameAr} onChange={(e) => setNewProduct({ ...newProduct, nameAr: e.target.value })} className="px-3 py-2 rounded-xl border text-xs" required />
            <input placeholder="السعر" type="number" value={newProduct.price} onChange={(e) => setNewProduct({ ...newProduct, price: e.target.value })} className="px-3 py-2 rounded-xl border text-xs" required />
            <select value={newProduct.category} onChange={(e) => setNewProduct({ ...newProduct, category: e.target.value })} className="px-3 py-2 rounded-xl border text-xs">
              {categories.filter((c) => c.id !== "all").map((c) => (
                <option key={c.id} value={c.id}>{c.nameAr}</option>
              ))}
            </select>
            <div className="md:col-span-2 space-y-2">
              <div className="flex flex-wrap items-center gap-2">
                <input
                  type="file"
                  accept="image/jpeg,image/png,image/webp"
                  disabled={uploadingImage}
                  onChange={(e) => {
                    const file = e.target.files?.[0];
                    handleUploadProductImage(file);
                    e.target.value = "";
                  }}
                  className="text-xs"
                />
                {uploadingImage && (
                  <span className="text-xs text-stone-500">جاري رفع الصورة...</span>
                )}
              </div>
              <input
                placeholder="رابط الصورة (https://...) أو سيتم تعبئته تلقائياً بعد الرفع"
                value={newProduct.image}
                onChange={(e) => setNewProduct({ ...newProduct, image: e.target.value })}
                className="w-full px-3 py-2 rounded-xl border text-xs"
                required
              />
            </div>
            <div className="flex items-center gap-3">
              {isSafeImageUrl(newProduct.image) && (
                <img
                  src={resolveMediaUrl(newProduct.image)}
                  alt="معاينة المنتج"
                  className="w-12 h-14 object-cover rounded-lg border shrink-0"
                />
              )}
              <button
                disabled={uploadingImage}
                className="flex-1 px-4 py-2 rounded-xl bg-[#6E1535] text-white text-xs font-bold disabled:opacity-50"
              >
                إضافة منتج
              </button>
            </div>
          </form>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {products.map((p) => (
              <div key={p.id} className="bg-white p-4 rounded-2xl border border-stone-200 flex justify-between items-center gap-3">
                <div>
                  <p className="font-bold text-sm">{p.nameAr}</p>
                  <p className="text-xs text-stone-500">السعر الحالي: {p.price} ج.م</p>
                  <p className="text-[11px] text-stone-400">المخزون: {JSON.stringify(p.stock || {})}</p>
                </div>
                <div className="flex items-center gap-2">
                  <input
                    type="number"
                    placeholder="سعر جديد"
                    value={editingPrice[p.id] || ""}
                    onChange={(e) => setEditingPrice({ ...editingPrice, [p.id]: e.target.value })}
                    className="w-20 px-2 py-1 border rounded-lg text-xs"
                  />
                  <button onClick={() => handleUpdateProductPrice(p.id)} className="px-2.5 py-1 rounded-lg bg-stone-900 text-white text-xs">حفظ</button>
                  <button onClick={() => handleDeleteProduct(p.id)} className="px-2.5 py-1 rounded-lg bg-red-50 text-red-700 text-xs">حذف</button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {tab === "promos" && (
        <div className="space-y-4">
          <form onSubmit={handleAddPromo} className="bg-white p-4 rounded-2xl border border-stone-200 flex flex-wrap gap-2">
            <input placeholder="الكود (مثل HAIDY10)" value={newPromo.code} onChange={(e) => setNewPromo({ ...newPromo, code: e.target.value })} className="px-3 py-2 rounded-xl border text-xs" required />
            <input placeholder="صاحب الكود" value={newPromo.creator} onChange={(e) => setNewPromo({ ...newPromo, creator: e.target.value })} className="px-3 py-2 rounded-xl border text-xs" />
            <select value={newPromo.type} onChange={(e) => setNewPromo({ ...newPromo, type: e.target.value })} className="px-3 py-2 rounded-xl border text-xs">
              <option value="percent">نسبة %</option>
              <option value="fixed">مبلغ ثابت</option>
            </select>
            <input type="number" placeholder="القيمة" value={newPromo.value} onChange={(e) => setNewPromo({ ...newPromo, value: e.target.value })} className="w-24 px-3 py-2 rounded-xl border text-xs" required />
            <button className="px-4 py-2 rounded-xl bg-[#6E1535] text-white text-xs font-bold">إضافة كود</button>
          </form>
          <div className="space-y-2">
            {promos.map((pr) => (
              <div key={pr.id} className="bg-white p-3 rounded-xl border flex justify-between items-center text-xs">
                <div>
                  <span className="font-bold">{pr.code}</span> — {pr.value}{pr.type === "percent" ? "%" : " ج.م"} — استخدام: {pr.usageCount}
                </div>
                <button
                  onClick={() => handleTogglePromo(pr.id)}
                  className={`px-3 py-1 rounded-lg font-bold ${pr.active ? "bg-emerald-100 text-emerald-800" : "bg-stone-200 text-stone-600"}`}
                >
                  {pr.active ? "مفعل (إيقاف)" : "موقوف (تفعيل)"}
                </button>
              </div>
            ))}
          </div>
        </div>
      )}

      {tab === "categories" && (
        <div className="space-y-3">
          <form onSubmit={handleAddCategory} className="bg-white p-4 rounded-2xl border flex gap-2">
            <input placeholder="اسم القسم (عربي)" value={newCategory.nameAr} onChange={(e) => setNewCategory({ ...newCategory, nameAr: e.target.value })} className="px-3 py-2 rounded-xl border text-xs" required />
            <input placeholder="Category (EN)" value={newCategory.nameEn} onChange={(e) => setNewCategory({ ...newCategory, nameEn: e.target.value })} className="px-3 py-2 rounded-xl border text-xs" />
            <button className="px-4 py-2 rounded-xl bg-[#6E1535] text-white text-xs font-bold">إضافة قسم</button>
          </form>
          <div className="flex flex-wrap gap-2">
            {categories.map((c) => (
              <span key={c.id} className="px-3 py-1.5 bg-white border rounded-xl text-xs font-semibold">{c.nameAr}</span>
            ))}
          </div>
        </div>
      )}

      {tab === "logs" && (
        <div className="bg-white rounded-2xl border border-stone-200 divide-y">
          {logs.map((l) => (
            <div key={l.id} className="p-3 text-xs flex justify-between gap-2">
              <span><strong>{l.action}</strong> — {l.detail}</span>
              <span className="text-stone-400">{new Date(l.createdAt).toLocaleString("ar-EG")}</span>
            </div>
          ))}
        </div>
      )}

      {receiptUrl && (
        <div className="fixed inset-0 z-50 bg-black/70 flex items-center justify-center p-4" onClick={() => setReceiptUrl("")}>
          <div className="bg-white rounded-2xl p-4 max-w-lg w-full" onClick={(e) => e.stopPropagation()}>
            <div className="flex justify-between items-center mb-3">
              <span className="font-bold text-sm">إيصال الطلب #{receiptOrderId}</span>
              <button onClick={() => setReceiptUrl("")} className="text-xs text-red-600 font-bold">إغلاق</button>
            </div>
            <img src={receiptUrl} alt="Receipt" className="w-full max-h-[70vh] object-contain rounded-xl border" />
          </div>
        </div>
      )}
    </div>
  );
}

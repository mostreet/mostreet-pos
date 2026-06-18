import React, { useState, useMemo, useCallback, useRef } from "react";
import {
  Plus, Trash2, Upload, Printer, Search, CheckCircle2, Circle,
  Shirt, Sparkles, QrCode, X, ChevronRight, Lock, Receipt as ReceiptIcon,
  LayoutGrid, ClipboardList, AlertCircle, Banknote
} from "lucide-react";

/* =========================================================================
   DESIGN TOKENS — Mostreet streetwear dark mode
   ========================================================================= */
const C = {
  bg: "#0E0E10",
  surface: "#17171A",
  surfaceRaised: "#202023",
  hairline: "#2A2A2E",
  text: "#F4F4F2",
  textMuted: "#8A8A8E",
  accent: "#FF3B4E",     // Mostreet coral-red
  accentDim: "#5C1A22",
  acid: "#D4FF3D",       // acid lime — used sparingly for "go/ready" states
  paper: "#F4F1EA",      // receipt paper cream
  paperInk: "#1B1B1A",
};

/* =========================================================================
   MOCK MASTER DATA (mirrors Mostreet's physical price list / seed data)
   In production these come from GET /products/* endpoints.
   ========================================================================= */
const TSHIRT_TYPES = [
  { id: "ct30", name: "Cotton Combed 30'S", price: 38000 },
  { id: "ct24", name: "Cotton Combed 24'S", price: 42000 },
  { id: "ct20", name: "Cotton Combed 20'S", price: 50000 },
  { id: "boxy16", name: "Boxy B/W 16'S", price: 72000 },
  { id: "over24", name: "Oversize 24'S", price: 58000 },
  { id: "anak30", name: "2-12 Tahun 30'S", price: 28000 },
];

const COLORS = ["Hitam", "Putih", "Navy", "Maroon", "Army", "Denim", "Cream", "Biru Langit", "Mustard", "Coklat"];

const SIZES = [
  { id: "s", label: "S", upcharge: 0 }, { id: "m", label: "M", upcharge: 0 },
  { id: "l", label: "L", upcharge: 0 }, { id: "xl", label: "XL", upcharge: 0 },
  { id: "2xl", label: "2XL", upcharge: 5000 }, { id: "3xl", label: "3XL", upcharge: 10000 },
  { id: "4xl", label: "4XL", upcharge: 15000 }, { id: "5xl", label: "5XL", upcharge: 20000 },
];

const TECHNIQUES = ["DTF", "DTG", "Rubber"];

const PRINT_SIZES = [
  { id: "press", name: "Press", price: 3000 },
  { id: "a6", name: "A6", price: 6000 },
  { id: "a5", name: "A5", price: 8000 },
  { id: "a4", name: "A4", price: 12000 },
  { id: "a3", name: "A3", price: 18000 },
  { id: "a3p", name: "A3+", price: 22000 },
  { id: "a2", name: "A2", price: 25000 },
];

const PLACEMENTS = ["Depan", "Belakang", "Lengan Kiri", "Lengan Kanan"];

const ADDONS = [
  { id: "logo1", name: "Logo Lengan 1", price: 3000 },
  { id: "logo2", name: "Logo Lengan 2", price: 5000 },
  { id: "strip", name: "Sablon Strip Lengan Panjang", price: 16000 },
  { id: "l34", name: "Lengan 3/4", price: 10000 },
  { id: "l78", name: "Lengan 7/8", price: 10000 },
  { id: "lp", name: "Lengan Panjang", price: 10000 },
];

const DESIGN_LEVELS = [
  { id: "simple", name: "Simple", price: 5000 },
  { id: "normal", name: "Normal", price: 20000 },
  { id: "hard", name: "Hard", price: 35000 },
];

const DISCOUNT_TIERS = [
  { min: 1, max: 11, perPc: 0 },
  { min: 12, max: 35, perPc: 2000 },
  { min: 36, max: 99, perPc: 3000 },
  { min: 100, max: Infinity, perPc: 5000 },
];

const OWNER_PIN = "1234"; // demo only — real check happens server-side

/* =========================================================================
   HELPERS
   ========================================================================= */
const formatRupiah = (n) => `Rp ${Math.max(0, Math.round(n || 0)).toLocaleString("id-ID")}`;

const formatTanggalWIB = (d = new Date()) =>
  new Intl.DateTimeFormat("id-ID", { day: "2-digit", month: "2-digit", year: "numeric", timeZone: "Asia/Jakarta" }).format(d);

const formatJamWIB = (d = new Date()) =>
  new Intl.DateTimeFormat("id-ID", { hour: "2-digit", minute: "2-digit", timeZone: "Asia/Jakarta" }).format(d) + " WIB";

const tierFor = (qty) => DISCOUNT_TIERS.find((t) => qty >= t.min && qty <= t.max) || DISCOUNT_TIERS[0];

let cartCounter = 0;
const nextCartId = () => `cart_${++cartCounter}_${Date.now()}`;

/* =========================================================================
   STATUS BOARD MOCK DATA
   ========================================================================= */
const STATUS_COLUMNS = [
  { key: "pending", label: "Pending" },
  { key: "printing", label: "Printing" },
  { key: "quality_check", label: "Quality Check" },
  { key: "ready_pickup", label: "Siap Diambil" },
];

const initialOrders = [
  { id: "MST-260618-0001", customer: "Rangga", qty: 12, status: "printing", total: 528000, paid: 528000 },
  { id: "MST-260618-0002", customer: "Klinik Sehat", qty: 36, status: "pending", total: 1980000, paid: 1000000 },
  { id: "MST-260617-0014", customer: "Dewi", qty: 3, status: "quality_check", total: 174000, paid: 174000 },
  { id: "MST-260617-0009", customer: "Komunitas Lari Pagi", qty: 50, status: "ready_pickup", total: 2650000, paid: 2650000 },
];

/* =========================================================================
   MAIN COMPONENT
   ========================================================================= */
export default function CashierDashboard() {
  const [tab, setTab] = useState("order"); // 'order' | 'board'
  const [cashierName] = useState("Kasir: Bagas");

  /* ---- order draft (the configurator currently being filled) ---- */
  const blankDraft = {
    tshirtTypeId: TSHIRT_TYPES[0].id,
    color: COLORS[0],
    sizeId: SIZES[2].id,
    qty: 1,
    technique: TECHNIQUES[0],
    prints: [{ printSizeId: "a5", placement: "Depan" }],
    addonIds: [],
    designId: "simple",
  };
  const [draft, setDraft] = useState(blankDraft);
  const [cart, setCart] = useState([]); // committed line items for this invoice
  const [customer, setCustomer] = useState({ name: "", phone: "" });
  const [mockup, setMockup] = useState(null);
  const [paymentMode, setPaymentMode] = useState("full"); // 'full' | 'dp'
  const [dpAmount, setDpAmount] = useState(0);
  const [manualDiscount, setManualDiscount] = useState({ active: false, type: "fixed", value: 0, pin: "" });
  const [printWidth, setPrintWidth] = useState(80); // 58 | 80 mm
  const fileInputRef = useRef(null);

  /* ---- price a single draft/cart line ---- */
  const priceLine = useCallback((line) => {
    const tshirt = TSHIRT_TYPES.find((t) => t.id === line.tshirtTypeId);
    const size = SIZES.find((s) => s.id === line.sizeId);
    const printsCost = line.prints.reduce((sum, p) => sum + (PRINT_SIZES.find((ps) => ps.id === p.printSizeId)?.price || 0), 0);
    const addonsCost = line.addonIds.reduce((sum, id) => sum + (ADDONS.find((a) => a.id === id)?.price || 0), 0);
    const designFee = DESIGN_LEVELS.find((d) => d.id === line.designId)?.price || 0;
    const perPcPrice = (tshirt?.price || 0) + (size?.upcharge || 0) + printsCost + addonsCost;
    const lineSubtotal = perPcPrice * line.qty + designFee; // design fee charged once per line, not per pc
    return { tshirt, size, printsCost, addonsCost, designFee, perPcPrice, lineSubtotal };
  }, []);

  /* ---- atomic cart mutations: always use functional updates so rapid
     clicks never read stale state ---- */
  const addDraftToCart = () => {
    setCart((prev) => [...prev, { ...draft, prints: [...draft.prints], addonIds: [...draft.addonIds], cartId: nextCartId() }]);
    setDraft(blankDraft);
  };
  const removeFromCart = (cartId) => setCart((prev) => prev.filter((l) => l.cartId !== cartId));
  const updateDraftQty = (delta) => setDraft((prev) => ({ ...prev, qty: Math.max(1, prev.qty + delta) }));
  const toggleDraftAddon = (id) =>
    setDraft((prev) => ({
      ...prev,
      addonIds: prev.addonIds.includes(id) ? prev.addonIds.filter((a) => a !== id) : [...prev.addonIds, id],
    }));
  const addPrint = () => setDraft((prev) => ({ ...prev, prints: [...prev.prints, { printSizeId: "a6", placement: "Belakang" }] }));
  const removePrint = (idx) => setDraft((prev) => ({ ...prev, prints: prev.prints.filter((_, i) => i !== idx) }));
  const updatePrint = (idx, key, value) =>
    setDraft((prev) => ({ ...prev, prints: prev.prints.map((p, i) => (i === idx ? { ...p, [key]: value } : p)) }));

  /* ---- whole-invoice totals + automatic quantity discount engine ---- */
  const totals = useMemo(() => {
    const priced = cart.map((line) => ({ line, ...priceLine(line) }));
    const totalQty = cart.reduce((s, l) => s + l.qty, 0);
    const tier = tierFor(totalQty || 1);
    const perPcSubtotal = priced.reduce((s, p) => s + p.perPcPrice * p.line.qty, 0);
    const designFeeTotal = priced.reduce((s, p) => s + p.designFee, 0);
    const subtotal = perPcSubtotal + designFeeTotal;
    const autoDiscount = tier.perPc * totalQty;

    let manualAmount = 0;
    if (manualDiscount.active && manualDiscount.pin === OWNER_PIN) {
      manualAmount =
        manualDiscount.type === "percentage"
          ? Math.round((subtotal - autoDiscount) * (manualDiscount.value / 100))
          : manualDiscount.value;
    }
    const discountAmount = autoDiscount + manualAmount;
    const total = Math.max(0, subtotal - discountAmount);
    const dp = paymentMode === "dp" ? Math.min(dpAmount, total) : total;
    const remaining = total - dp;

    return { priced, totalQty, tier, subtotal, autoDiscount, manualAmount, discountAmount, total, dp, remaining };
  }, [cart, priceLine, manualDiscount, paymentMode, dpAmount]);

  const orderCode = useMemo(() => `MST-${formatTanggalWIB().split("/").reverse().join("").slice(2)}-${String(101 + cart.length).padStart(4, "0")}`, [cart.length]);

  const draftPricing = priceLine(draft);

  return (
    <div className="min-h-screen w-full" style={{ backgroundColor: C.bg, color: C.text, fontFamily: "'Manrope', system-ui, sans-serif" }}>
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=Anton&family=Space+Mono:wght@400;700&family=Manrope:wght@400;600;700;800&display=swap');
        .font-display { font-family: 'Anton', 'Manrope', sans-serif; }
        .font-mono-receipt { font-family: 'Space Mono', monospace; }
        ::-webkit-scrollbar { width: 6px; height: 6px; }
        ::-webkit-scrollbar-thumb { background: ${C.hairline}; border-radius: 4px; }
      `}</style>

      {/* ===================== TOP BAR ===================== */}
      <header className="flex items-center justify-between px-4 sm:px-6 py-4 border-b" style={{ borderColor: C.hairline }}>
        <div className="flex items-center gap-3">
          <div className="w-9 h-9 rounded-md flex items-center justify-center font-display text-lg" style={{ backgroundColor: C.accent, color: C.bg }}>M</div>
          <div>
            <h1 className="font-display text-xl sm:text-2xl leading-none tracking-wide">MOSTREET</h1>
            <p className="text-[11px] uppercase tracking-[0.2em]" style={{ color: C.textMuted }}>Point of Sale — Kasir</p>
          </div>
        </div>
        <div className="flex items-center gap-4">
          <div className="hidden sm:block text-right">
            <p className="text-sm font-semibold">{cashierName}</p>
            <p className="text-xs font-mono-receipt" style={{ color: C.textMuted }}>{formatTanggalWIB()} · {formatJamWIB()}</p>
          </div>
          <span className="text-xs px-2 py-1 rounded-full border" style={{ borderColor: C.accent, color: C.accent }}>CASHIER</span>
        </div>
      </header>

      {/* ===================== TAB SWITCH ===================== */}
      <div className="flex gap-2 px-4 sm:px-6 pt-4">
        {[
          { key: "order", label: "Buat Pesanan", icon: ClipboardList },
          { key: "board", label: "Pantau Status", icon: LayoutGrid },
        ].map(({ key, label, icon: Icon }) => (
          <button
            key={key}
            onClick={() => setTab(key)}
            className="flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-semibold transition-colors"
            style={tab === key ? { backgroundColor: C.accent, color: C.bg } : { backgroundColor: C.surface, color: C.textMuted }}
          >
            <Icon size={16} /> {label}
          </button>
        ))}
      </div>

      {tab === "order" ? (
        <main className="grid grid-cols-1 lg:grid-cols-[1fr_400px] gap-5 p-4 sm:p-6">
          {/* ===================== LEFT: ORDER BUILDER ===================== */}
          <div className="space-y-5">
            {/* Customer */}
            <section className="rounded-xl p-4" style={{ backgroundColor: C.surface }}>
              <p className="text-xs uppercase tracking-wider mb-3" style={{ color: C.textMuted }}>Data Pelanggan</p>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="flex items-center gap-2 px-3 py-2 rounded-lg" style={{ backgroundColor: C.surfaceRaised }}>
                  <Search size={15} style={{ color: C.textMuted }} />
                  <input
                    value={customer.name}
                    onChange={(e) => setCustomer((p) => ({ ...p, name: e.target.value }))}
                    placeholder="Nama pelanggan"
                    className="bg-transparent outline-none text-sm w-full placeholder:text-zinc-500"
                  />
                </div>
                <input
                  value={customer.phone}
                  onChange={(e) => setCustomer((p) => ({ ...p, phone: e.target.value }))}
                  placeholder="No. HP"
                  className="px-3 py-2 rounded-lg bg-transparent outline-none text-sm placeholder:text-zinc-500"
                  style={{ backgroundColor: C.surfaceRaised }}
                />
              </div>
            </section>

            {/* Configurator */}
            <section className="rounded-xl p-4 space-y-5" style={{ backgroundColor: C.surface }}>
              <p className="text-xs uppercase tracking-wider flex items-center gap-2" style={{ color: C.textMuted }}>
                <Shirt size={14} /> Konfigurasi Kaos
              </p>

              {/* Bahan + warna + ukuran + qty */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                <Field label="Bahan">
                  <select value={draft.tshirtTypeId} onChange={(e) => setDraft((p) => ({ ...p, tshirtTypeId: e.target.value }))} className="select-pill">
                    {TSHIRT_TYPES.map((t) => <option key={t.id} value={t.id}>{t.name}</option>)}
                  </select>
                </Field>
                <Field label="Warna">
                  <select value={draft.color} onChange={(e) => setDraft((p) => ({ ...p, color: e.target.value }))} className="select-pill">
                    {COLORS.map((c) => <option key={c} value={c}>{c}</option>)}
                  </select>
                </Field>
                <Field label="Ukuran">
                  <select value={draft.sizeId} onChange={(e) => setDraft((p) => ({ ...p, sizeId: e.target.value }))} className="select-pill">
                    {SIZES.map((s) => <option key={s.id} value={s.id}>{s.label}{s.upcharge ? ` (+${s.upcharge / 1000}K)` : ""}</option>)}
                  </select>
                </Field>
                <Field label="Jumlah (pcs)">
                  <div className="flex items-center rounded-lg overflow-hidden" style={{ backgroundColor: C.surfaceRaised }}>
                    <button onClick={() => updateDraftQty(-1)} className="px-3 py-2 text-lg" style={{ color: C.accent }}>−</button>
                    <span className="flex-1 text-center text-sm font-mono-receipt">{draft.qty}</span>
                    <button onClick={() => updateDraftQty(1)} className="px-3 py-2 text-lg" style={{ color: C.accent }}>+</button>
                  </div>
                </Field>
              </div>

              {/* Teknik cetak */}
              <div>
                <p className="text-xs mb-2" style={{ color: C.textMuted }}>Teknik Cetak</p>
                <div className="flex gap-2 flex-wrap">
                  {TECHNIQUES.map((t) => (
                    <Chip key={t} active={draft.technique === t} onClick={() => setDraft((p) => ({ ...p, technique: t }))}>{t}</Chip>
                  ))}
                </div>
              </div>

              {/* Prints (posisi + ukuran cetak), bisa lebih dari satu */}
              <div>
                <div className="flex items-center justify-between mb-2">
                  <p className="text-xs" style={{ color: C.textMuted }}>Posisi & Ukuran Cetak</p>
                  <button onClick={addPrint} className="text-xs flex items-center gap-1" style={{ color: C.accent }}><Plus size={13} /> Tambah posisi</button>
                </div>
                <div className="space-y-2">
                  {draft.prints.map((p, idx) => (
                    <div key={idx} className="flex gap-2 items-center">
                      <select value={p.placement} onChange={(e) => updatePrint(idx, "placement", e.target.value)} className="select-pill flex-1">
                        {PLACEMENTS.map((pl) => <option key={pl} value={pl}>{pl}</option>)}
                      </select>
                      <select value={p.printSizeId} onChange={(e) => updatePrint(idx, "printSizeId", e.target.value)} className="select-pill flex-1">
                        {PRINT_SIZES.map((ps) => <option key={ps.id} value={ps.id}>{ps.name} ({formatRupiah(ps.price)})</option>)}
                      </select>
                      {draft.prints.length > 1 && (
                        <button onClick={() => removePrint(idx)}><Trash2 size={15} style={{ color: C.textMuted }} /></button>
                      )}
                    </div>
                  ))}
                </div>
              </div>

              {/* Addons */}
              <div>
                <p className="text-xs mb-2" style={{ color: C.textMuted }}>Tambahan</p>
                <div className="flex flex-wrap gap-2">
                  {ADDONS.map((a) => (
                    <Chip key={a.id} small active={draft.addonIds.includes(a.id)} onClick={() => toggleDraftAddon(a.id)}>
                      {a.name} · {formatRupiah(a.price)}
                    </Chip>
                  ))}
                </div>
              </div>

              {/* Design complexity */}
              <div>
                <p className="text-xs mb-2 flex items-center gap-1" style={{ color: C.textMuted }}><Sparkles size={13} /> Tingkat Kerumitan Desain (sekali per desain)</p>
                <div className="flex gap-2">
                  {DESIGN_LEVELS.map((d) => (
                    <Chip key={d.id} active={draft.designId === d.id} onClick={() => setDraft((p) => ({ ...p, designId: d.id }))}>
                      {d.name} · {formatRupiah(d.price)}
                    </Chip>
                  ))}
                </div>
              </div>

              {/* Mockup upload */}
              <div>
                <p className="text-xs mb-2" style={{ color: C.textMuted }}>File Desain / Mockup</p>
                <button
                  onClick={() => fileInputRef.current?.click()}
                  className="w-full flex items-center justify-center gap-2 py-3 rounded-lg border border-dashed text-sm"
                  style={{ borderColor: C.hairline, color: mockup ? C.acid : C.textMuted }}
                >
                  <Upload size={15} /> {mockup ? `Terpasang: ${mockup}` : "Unggah file desain (terhubung ke invoice ini)"}
                </button>
                <input ref={fileInputRef} type="file" accept="image/*,.pdf" className="hidden" onChange={(e) => setMockup(e.target.files?.[0]?.name || null)} />
              </div>

              <div className="flex items-center justify-between pt-2 border-t" style={{ borderColor: C.hairline }}>
                <p className="text-sm" style={{ color: C.textMuted }}>Subtotal item ini: <span className="font-mono-receipt" style={{ color: C.text }}>{formatRupiah(draftPricing.lineSubtotal)}</span></p>
                <button onClick={addDraftToCart} className="flex items-center gap-2 px-4 py-2 rounded-lg font-semibold text-sm" style={{ backgroundColor: C.accent, color: C.bg }}>
                  <Plus size={16} /> Tambah ke Pesanan
                </button>
              </div>
            </section>

            {/* Cart list */}
            {cart.length > 0 && (
              <section className="rounded-xl p-4 space-y-2" style={{ backgroundColor: C.surface }}>
                <p className="text-xs uppercase tracking-wider mb-2" style={{ color: C.textMuted }}>Item dalam Pesanan ({totals.totalQty} pcs)</p>
                {totals.priced.map(({ line, lineSubtotal, tshirt, size }) => (
                  <div key={line.cartId} className="flex items-center justify-between py-2 px-3 rounded-lg" style={{ backgroundColor: C.surfaceRaised }}>
                    <div className="text-sm">
                      <p className="font-semibold">{tshirt?.name} · {line.color} · {size?.label} × {line.qty}</p>
                      <p className="text-xs" style={{ color: C.textMuted }}>{line.technique} · {line.prints.map((p) => `${p.placement} (${PRINT_SIZES.find((ps) => ps.id === p.printSizeId)?.name})`).join(", ")}</p>
                    </div>
                    <div className="flex items-center gap-3">
                      <span className="font-mono-receipt text-sm">{formatRupiah(lineSubtotal)}</span>
                      <button onClick={() => removeFromCart(line.cartId)}><X size={16} style={{ color: C.textMuted }} /></button>
                    </div>
                  </div>
                ))}
              </section>
            )}
          </div>

          {/* ===================== RIGHT: LIVE RECEIPT PREVIEW (signature element) ===================== */}
          <aside className="lg:sticky lg:top-4 self-start space-y-3">
            <div className="flex items-center justify-between">
              <p className="text-xs uppercase tracking-wider flex items-center gap-2" style={{ color: C.textMuted }}><ReceiptIcon size={14} /> Pratinjau Struk</p>
              <div className="flex rounded-md overflow-hidden text-xs" style={{ backgroundColor: C.surface }}>
                {[58, 80].map((w) => (
                  <button key={w} onClick={() => setPrintWidth(w)} className="px-3 py-1.5" style={w === printWidth ? { backgroundColor: C.accent, color: C.bg } : { color: C.textMuted }}>{w}mm</button>
                ))}
              </div>
            </div>

            {/* Receipt mock — torn perforated edge motif, paper texture, monospace columns */}
            <div className="mx-auto shadow-2xl" style={{ width: printWidth === 58 ? 230 : 300, backgroundColor: C.paper, color: C.paperInk }}>
              <div className="h-2" style={{
                backgroundImage: `radial-gradient(circle, ${C.bg} 3px, transparent 3.5px)`,
                backgroundSize: "10px 10px", backgroundPosition: "0 -5px", backgroundColor: C.paper,
              }} />
              <div className="font-mono-receipt px-4 py-3 text-[11px] leading-snug">
                <p className="text-center font-bold text-sm">MOSTREET APPAREL</p>
                <p className="text-center" style={{ color: "#555" }}>Custom Kaos Satuan</p>
                <p className="text-center mb-2" style={{ color: "#555" }}>{formatTanggalWIB()} {formatJamWIB()}</p>
                <Dashes />
                <p>No. {orderCode}</p>
                <p>Kasir: {cashierName.replace("Kasir: ", "")}</p>
                <p>Plg: {customer.name || "Umum"}{customer.phone ? ` (${customer.phone})` : ""}</p>
                <Dashes />
                {totals.priced.length === 0 && <p className="text-center py-2" style={{ color: "#888" }}>Belum ada item</p>}
                {totals.priced.map(({ line, lineSubtotal, tshirt, size }) => (
                  <div key={line.cartId} className="mb-1.5">
                    <p>{tshirt?.name} {line.color} {size?.label}</p>
                    <div className="flex justify-between"><span>{line.qty} pcs · {line.technique}</span><span>{formatRupiah(lineSubtotal)}</span></div>
                  </div>
                ))}
                <Dashes />
                <Row label="Subtotal" value={formatRupiah(totals.subtotal)} />
                {totals.autoDiscount > 0 && (
                  <Row label={`Diskon Grosir (${totals.totalQty} pcs)`} value={`-${formatRupiah(totals.autoDiscount)}`} accent />
                )}
                {totals.manualAmount > 0 && <Row label="Diskon Tambahan" value={`-${formatRupiah(totals.manualAmount)}`} accent />}
                <Dashes />
                <Row label="TOTAL BAYAR" value={formatRupiah(totals.total)} bold />
                {paymentMode === "dp" && (
                  <>
                    <Row label="Uang Muka (DP)" value={formatRupiah(totals.dp)} />
                    <Row label="Sisa Tagihan" value={formatRupiah(totals.remaining)} bold accent />
                  </>
                )}
                <Dashes />
                <p className="text-center" style={{ color: "#555" }}>
                  {totals.remaining > 0 ? "Pesanan diambil setelah lunas." : "Lunas — siap diproses. Terima kasih!"}
                </p>
                <div className="flex justify-center pt-2">
                  <div className="w-14 h-14 grid grid-cols-4 gap-px" style={{ backgroundColor: C.paperInk }}>
                    {Array.from({ length: 16 }).map((_, i) => <div key={i} style={{ backgroundColor: Math.random() > 0.5 ? C.paper : C.paperInk }} />)}
                  </div>
                </div>
                <p className="text-center text-[9px] mt-1" style={{ color: "#888" }}><QrCode size={9} className="inline" /> scan untuk lacak status</p>
              </div>
              <div className="h-2" style={{
                backgroundImage: `radial-gradient(circle, ${C.bg} 3px, transparent 3.5px)`,
                backgroundSize: "10px 10px", backgroundPosition: "0 -5px", backgroundColor: C.paper,
              }} />
            </div>

            {/* Payment controls */}
            <div className="rounded-xl p-4 space-y-3" style={{ backgroundColor: C.surface }}>
              <div className="flex gap-2">
                {[{ k: "full", l: "Bayar Penuh" }, { k: "dp", l: "Uang Muka (DP)" }].map((m) => (
                  <button key={m.k} onClick={() => setPaymentMode(m.k)} className="flex-1 py-2 rounded-lg text-sm font-semibold"
                    style={paymentMode === m.k ? { backgroundColor: C.accent, color: C.bg } : { backgroundColor: C.surfaceRaised, color: C.textMuted }}>
                    {m.l}
                  </button>
                ))}
              </div>
              {paymentMode === "dp" && (
                <div className="flex items-center gap-2 px-3 py-2 rounded-lg" style={{ backgroundColor: C.surfaceRaised }}>
                  <Banknote size={15} style={{ color: C.textMuted }} />
                  <input type="number" value={dpAmount || ""} onChange={(e) => setDpAmount(Number(e.target.value))}
                    placeholder="Nominal DP" className="bg-transparent outline-none text-sm w-full" />
                </div>
              )}

              {/* Manual discount — owner-gated */}
              <details className="text-sm">
                <summary className="cursor-pointer flex items-center gap-2" style={{ color: C.textMuted }}><Lock size={13} /> Diskon manual (perlu PIN Owner)</summary>
                <div className="mt-2 space-y-2 pl-1">
                  <div className="flex gap-2">
                    <select value={manualDiscount.type} onChange={(e) => setManualDiscount((p) => ({ ...p, type: e.target.value }))} className="select-pill">
                      <option value="fixed">Nominal (Rp)</option>
                      <option value="percentage">Persen (%)</option>
                    </select>
                    <input type="number" placeholder="Nilai" value={manualDiscount.value || ""}
                      onChange={(e) => setManualDiscount((p) => ({ ...p, value: Number(e.target.value) }))}
                      className="select-pill flex-1" />
                  </div>
                  <input type="password" placeholder="PIN Owner" value={manualDiscount.pin}
                    onChange={(e) => setManualDiscount((p) => ({ ...p, pin: e.target.value, active: true }))}
                    className="select-pill w-full" />
                  {manualDiscount.active && manualDiscount.pin && manualDiscount.pin !== OWNER_PIN && (
                    <p className="text-xs flex items-center gap-1" style={{ color: C.accent }}><AlertCircle size={12} /> PIN tidak valid — diskon manual belum diterapkan</p>
                  )}
                </div>
              </details>

              <button
                disabled={cart.length === 0}
                className="w-full flex items-center justify-center gap-2 py-3 rounded-lg font-bold disabled:opacity-40"
                style={{ backgroundColor: C.acid, color: "#10130A" }}
              >
                <CheckCircle2 size={17} /> Simpan Transaksi
              </button>
              <button disabled={cart.length === 0} className="w-full flex items-center justify-center gap-2 py-2.5 rounded-lg text-sm font-semibold border disabled:opacity-40" style={{ borderColor: C.hairline, color: C.text }}>
                <Printer size={15} /> Cetak Struk ({printWidth}mm)
              </button>
            </div>
          </aside>
        </main>
      ) : (
        <StatusBoard />
      )}
    </div>
  );
}

/* =========================================================================
   STATUS BOARD TAB
   ========================================================================= */
function StatusBoard() {
  const [orders, setOrders] = useState(initialOrders);

  const advance = (id) => {
    setOrders((prev) =>
      prev.map((o) => {
        if (o.id !== id) return o;
        const idx = STATUS_COLUMNS.findIndex((c) => c.key === o.status);
        const next = STATUS_COLUMNS[idx + 1];
        if (!next) return o; // sudah di kolom terakhir -> "selesai/diambil" via tombol khusus
        return { ...o, status: next.key };
      })
    );
  };

  const complete = (id) => {
    setOrders((prev) => prev.map((o) => (o.id === id && o.paid >= o.total ? { ...o, status: "completed" } : o)));
  };

  return (
    <main className="p-4 sm:p-6">
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {STATUS_COLUMNS.map((col) => {
          const items = orders.filter((o) => o.status === col.key);
          return (
            <div key={col.key} className="rounded-xl p-3" style={{ backgroundColor: C.surface }}>
              <div className="flex items-center justify-between mb-3 px-1">
                <p className="text-sm font-semibold">{col.label}</p>
                <span className="text-xs px-2 py-0.5 rounded-full" style={{ backgroundColor: C.surfaceRaised, color: C.textMuted }}>{items.length}</span>
              </div>
              <div className="space-y-2">
                {items.map((o) => {
                  const remaining = o.total - o.paid;
                  const isLastCol = col.key === "ready_pickup";
                  return (
                    <div key={o.id} className="rounded-lg p-3" style={{ backgroundColor: C.surfaceRaised }}>
                      <p className="text-sm font-semibold font-mono-receipt">{o.id}</p>
                      <p className="text-xs" style={{ color: C.textMuted }}>{o.customer} · {o.qty} pcs</p>
                      <p className="text-xs mt-1" style={{ color: remaining > 0 ? C.accent : C.acid }}>
                        {remaining > 0 ? `Sisa ${formatRupiah(remaining)}` : "Lunas"}
                      </p>
                      {!isLastCol ? (
                        <button onClick={() => advance(o.id)} className="mt-2 w-full flex items-center justify-center gap-1 text-xs py-1.5 rounded-md" style={{ backgroundColor: C.accent, color: C.bg }}>
                          Lanjut <ChevronRight size={13} />
                        </button>
                      ) : (
                        <button
                          onClick={() => complete(o.id)}
                          disabled={remaining > 0}
                          title={remaining > 0 ? "Lunasi sisa pembayaran dulu" : "Tandai sudah diambil"}
                          className="mt-2 w-full flex items-center justify-center gap-1 text-xs py-1.5 rounded-md disabled:opacity-40"
                          style={{ backgroundColor: C.acid, color: "#10130A" }}
                        >
                          <CheckCircle2 size={13} /> {remaining > 0 ? "Belum Lunas" : "Selesai / Diambil"}
                        </button>
                      )}
                    </div>
                  );
                })}
                {items.length === 0 && <p className="text-xs text-center py-6" style={{ color: C.textMuted }}><Circle size={12} className="inline mb-0.5" /> Kosong</p>}
              </div>
            </div>
          );
        })}
      </div>
    </main>
  );
}

/* =========================================================================
   SMALL UI PRIMITIVES
   ========================================================================= */
function Field({ label, children }) {
  return (
    <label className="block">
      <span className="text-[11px] block mb-1" style={{ color: C.textMuted }}>{label}</span>
      {children}
    </label>
  );
}

function Chip({ active, onClick, children, small }) {
  return (
    <button
      onClick={onClick}
      className={`rounded-full border ${small ? "px-3 py-1 text-xs" : "px-4 py-1.5 text-sm"} font-medium transition-colors`}
      style={active ? { backgroundColor: C.accent, borderColor: C.accent, color: C.bg } : { borderColor: C.hairline, color: C.textMuted }}
    >
      {children}
    </button>
  );
}

function Dashes() {
  return <p style={{ color: "#999" }}>{"-".repeat(34)}</p>;
}

function Row({ label, value, bold, accent }) {
  return (
    <div className="flex justify-between" style={{ fontWeight: bold ? 700 : 400, color: accent ? "#B3001B" : C.paperInk }}>
      <span>{label}</span>
      <span>{value}</span>
    </div>
  );
}

/* Tailwind can't see this custom class without a build step, so the
   "select-pill" look is applied via a tiny inline-style wrapper instead. */
const selectPillStyle = {
  backgroundColor: C.surfaceRaised,
  color: C.text,
  borderRadius: "0.5rem",
  padding: "0.5rem 0.75rem",
  fontSize: "0.875rem",
  outline: "none",
  border: `1px solid ${C.hairline}`,
};
// Inject the class once via a stylesheet tag so `.select-pill` works across the file.
if (typeof document !== "undefined" && !document.getElementById("mostreet-select-pill-style")) {
  const styleTag = document.createElement("style");
  styleTag.id = "mostreet-select-pill-style";
  styleTag.innerHTML = `.select-pill { background:${C.surfaceRaised}; color:${C.text}; border-radius:0.5rem; padding:0.5rem 0.75rem; font-size:0.875rem; outline:none; border:1px solid ${C.hairline}; }`;
  document.head.appendChild(styleTag);
}

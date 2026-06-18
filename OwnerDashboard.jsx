import React, { useState } from "react";
import {
  ResponsiveContainer, BarChart, Bar, LineChart, Line, XAxis, YAxis, Tooltip, CartesianGrid,
} from "recharts";
import {
  TrendingUp, Package, Users, Percent, AlertTriangle, Plus, Pencil, Trash2,
  LayoutDashboard, Boxes, UserCog, Tag, ShieldCheck,
} from "lucide-react";

/* =========================================================================
   DESIGN TOKENS — shared visual language with CashierDashboard
   ========================================================================= */
const C = {
  bg: "#0E0E10",
  surface: "#17171A",
  surfaceRaised: "#202023",
  hairline: "#2A2A2E",
  text: "#F4F4F2",
  textMuted: "#8A8A8E",
  accent: "#FF3B4E",
  acid: "#D4FF3D",
};

const formatRupiah = (n) => `Rp ${Math.max(0, Math.round(n || 0)).toLocaleString("id-ID")}`;

/* =========================================================================
   MOCK DATA — in production these come from /reports/* and /inventory
   ========================================================================= */
const dailyRevenue = [
  { hari: "12 Jun", omzet: 1240000 }, { hari: "13 Jun", omzet: 980000 },
  { hari: "14 Jun", omzet: 1560000 }, { hari: "15 Jun", omzet: 2010000 },
  { hari: "16 Jun", omzet: 1740000 }, { hari: "17 Jun", omzet: 2280000 },
  { hari: "18 Jun", omzet: 1920000 },
];

const monthlyProfit = [
  { bulan: "Jan", omzet: 38000000, biaya: 24000000 },
  { bulan: "Feb", omzet: 41500000, biaya: 26200000 },
  { bulan: "Mar", omzet: 39800000, biaya: 25100000 },
  { bulan: "Apr", omzet: 47200000, biaya: 29800000 },
  { bulan: "Mei", omzet: 52600000, biaya: 31400000 },
  { bulan: "Jun", omzet: 33100000, biaya: 20900000 },
].map((m) => ({ ...m, laba: m.omzet - m.biaya }));

const inventory = [
  { bahan: "Cotton Combed 30'S", warna: "Hitam", ukuran: "M", stok: 42, minStok: 10 },
  { bahan: "Cotton Combed 30'S", warna: "Hitam", ukuran: "L", stok: 6, minStok: 10 },
  { bahan: "Cotton Combed 30'S", warna: "Putih", ukuran: "M", stok: 28, minStok: 10 },
  { bahan: "Cotton Combed 24'S", warna: "Navy", ukuran: "L", stok: 3, minStok: 8 },
  { bahan: "Cotton Combed 24'S", warna: "Maroon", ukuran: "XL", stok: 15, minStok: 8 },
  { bahan: "Oversize 24'S", warna: "Cream", ukuran: "XL", stok: 9, minStok: 6 },
  { bahan: "Boxy B/W 16'S", warna: "Hitam", ukuran: "L", stok: 2, minStok: 5 },
];

const staffList = [
  { id: 1, nama: "Bagas Pratama", peran: "cashier", hp: "0812-xxxx-1122", aktif: true },
  { id: 2, nama: "Sinta Maharani", peran: "cashier", hp: "0812-xxxx-3344", aktif: true },
  { id: 3, nama: "Rendra Wijaya (Owner)", peran: "owner", hp: "0812-xxxx-0001", aktif: true },
];

const discountTiers = [
  { range: "1 - 11 pcs", potongan: 0 },
  { range: "12 - 35 pcs", potongan: 2000 },
  { range: "36 - 99 pcs", potongan: 3000 },
  { range: "100+ pcs", potongan: 5000 },
];

/* =========================================================================
   MAIN COMPONENT
   ========================================================================= */
export default function OwnerDashboard() {
  const [tab, setTab] = useState("overview");

  const todayRevenue = dailyRevenue[dailyRevenue.length - 1].omzet;
  const monthRevenue = monthlyProfit[monthlyProfit.length - 1].omzet;
  const monthProfit = monthlyProfit[monthlyProfit.length - 1].laba;
  const lowStockCount = inventory.filter((i) => i.stok <= i.minStok).length;

  const tabs = [
    { key: "overview", label: "Ringkasan", icon: LayoutDashboard },
    { key: "inventory", label: "Inventaris", icon: Boxes },
    { key: "staff", label: "Staf", icon: UserCog },
    { key: "pricing", label: "Aturan Harga", icon: Tag },
  ];

  return (
    <div className="min-h-screen w-full" style={{ backgroundColor: C.bg, color: C.text, fontFamily: "'Manrope', system-ui, sans-serif" }}>
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=Anton&family=Space+Mono:wght@400;700&family=Manrope:wght@400;600;700;800&display=swap');
        .font-display { font-family: 'Anton', 'Manrope', sans-serif; }
        .font-mono-receipt { font-family: 'Space Mono', monospace; }
      `}</style>

      {/* ===================== TOP BAR ===================== */}
      <header className="flex items-center justify-between px-4 sm:px-6 py-4 border-b" style={{ borderColor: C.hairline }}>
        <div className="flex items-center gap-3">
          <div className="w-9 h-9 rounded-md flex items-center justify-center font-display text-lg" style={{ backgroundColor: C.accent, color: C.bg }}>M</div>
          <div>
            <h1 className="font-display text-xl sm:text-2xl leading-none tracking-wide">MOSTREET</h1>
            <p className="text-[11px] uppercase tracking-[0.2em]" style={{ color: C.textMuted }}>Owner Dashboard</p>
          </div>
        </div>
        <span className="text-xs px-2 py-1 rounded-full border flex items-center gap-1" style={{ borderColor: C.acid, color: C.acid }}>
          <ShieldCheck size={12} /> OWNER
        </span>
      </header>

      {/* ===================== TABS ===================== */}
      <div className="flex gap-2 px-4 sm:px-6 pt-4 flex-wrap">
        {tabs.map(({ key, label, icon: Icon }) => (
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

      <main className="p-4 sm:p-6 space-y-6">
        {tab === "overview" && (
          <>
            {/* KPI cards */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              <KpiCard icon={TrendingUp} label="Omzet Hari Ini" value={formatRupiah(todayRevenue)} />
              <KpiCard icon={TrendingUp} label="Omzet Bulan Ini" value={formatRupiah(monthRevenue)} />
              <KpiCard icon={Percent} label="Laba Bersih Bulan Ini" value={formatRupiah(monthProfit)} highlight />
              <KpiCard icon={AlertTriangle} label="Item Stok Menipis" value={`${lowStockCount} item`} warn={lowStockCount > 0} />
            </div>

            {/* Charts */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
              <ChartCard title="Omzet 7 Hari Terakhir">
                <ResponsiveContainer width="100%" height={240}>
                  <BarChart data={dailyRevenue}>
                    <CartesianGrid stroke={C.hairline} vertical={false} />
                    <XAxis dataKey="hari" stroke={C.textMuted} fontSize={12} tickLine={false} axisLine={false} />
                    <YAxis stroke={C.textMuted} fontSize={11} tickLine={false} axisLine={false} tickFormatter={(v) => `${v / 1000000}jt`} />
                    <Tooltip
                      formatter={(v) => formatRupiah(v)}
                      contentStyle={{ backgroundColor: C.surfaceRaised, border: `1px solid ${C.hairline}`, borderRadius: 8, color: C.text }}
                    />
                    <Bar dataKey="omzet" fill={C.accent} radius={[4, 4, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </ChartCard>

              <ChartCard title="Omzet vs Laba Bersih Bulanan">
                <ResponsiveContainer width="100%" height={240}>
                  <LineChart data={monthlyProfit}>
                    <CartesianGrid stroke={C.hairline} vertical={false} />
                    <XAxis dataKey="bulan" stroke={C.textMuted} fontSize={12} tickLine={false} axisLine={false} />
                    <YAxis stroke={C.textMuted} fontSize={11} tickLine={false} axisLine={false} tickFormatter={(v) => `${v / 1000000}jt`} />
                    <Tooltip
                      formatter={(v) => formatRupiah(v)}
                      contentStyle={{ backgroundColor: C.surfaceRaised, border: `1px solid ${C.hairline}`, borderRadius: 8, color: C.text }}
                    />
                    <Line type="monotone" dataKey="omzet" stroke={C.textMuted} strokeWidth={2} dot={false} />
                    <Line type="monotone" dataKey="laba" stroke={C.acid} strokeWidth={2.5} dot={false} />
                  </LineChart>
                </ResponsiveContainer>
              </ChartCard>
            </div>
          </>
        )}

        {tab === "inventory" && (
          <div className="rounded-xl overflow-hidden" style={{ backgroundColor: C.surface }}>
            <div className="flex items-center justify-between p-4">
              <p className="text-sm font-semibold flex items-center gap-2"><Package size={15} /> Stok Kaos Polos</p>
              <button className="flex items-center gap-1 text-xs px-3 py-1.5 rounded-md" style={{ backgroundColor: C.accent, color: C.bg }}>
                <Plus size={13} /> Tambah Stok
              </button>
            </div>
            <table className="w-full text-sm">
              <thead>
                <tr style={{ color: C.textMuted }} className="text-left">
                  <th className="px-4 py-2 font-medium">Bahan</th>
                  <th className="px-4 py-2 font-medium">Warna</th>
                  <th className="px-4 py-2 font-medium">Ukuran</th>
                  <th className="px-4 py-2 font-medium">Stok</th>
                  <th className="px-4 py-2 font-medium">Status</th>
                </tr>
              </thead>
              <tbody>
                {inventory.map((i, idx) => {
                  const low = i.stok <= i.minStok;
                  return (
                    <tr key={idx} className="border-t" style={{ borderColor: C.hairline }}>
                      <td className="px-4 py-2.5">{i.bahan}</td>
                      <td className="px-4 py-2.5">{i.warna}</td>
                      <td className="px-4 py-2.5 font-mono-receipt">{i.ukuran}</td>
                      <td className="px-4 py-2.5 font-mono-receipt">{i.stok}</td>
                      <td className="px-4 py-2.5">
                        <span className="text-xs px-2 py-0.5 rounded-full" style={low ? { backgroundColor: "#3A1418", color: C.accent } : { backgroundColor: "#16261A", color: C.acid }}>
                          {low ? "Stok Menipis" : "Aman"}
                        </span>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}

        {tab === "staff" && (
          <div className="rounded-xl p-4" style={{ backgroundColor: C.surface }}>
            <div className="flex items-center justify-between mb-3">
              <p className="text-sm font-semibold flex items-center gap-2"><Users size={15} /> Manajemen Staf</p>
              <button className="flex items-center gap-1 text-xs px-3 py-1.5 rounded-md" style={{ backgroundColor: C.accent, color: C.bg }}>
                <Plus size={13} /> Tambah Staf
              </button>
            </div>
            <div className="space-y-2">
              {staffList.map((s) => (
                <div key={s.id} className="flex items-center justify-between p-3 rounded-lg" style={{ backgroundColor: C.surfaceRaised }}>
                  <div>
                    <p className="text-sm font-semibold">{s.nama}</p>
                    <p className="text-xs" style={{ color: C.textMuted }}>{s.hp}</p>
                  </div>
                  <div className="flex items-center gap-3">
                    <span className="text-xs px-2 py-0.5 rounded-full border" style={{ borderColor: s.peran === "owner" ? C.acid : C.hairline, color: s.peran === "owner" ? C.acid : C.textMuted }}>
                      {s.peran === "owner" ? "Owner" : "Kasir"}
                    </span>
                    <button><Pencil size={14} style={{ color: C.textMuted }} /></button>
                    <button><Trash2 size={14} style={{ color: C.textMuted }} /></button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {tab === "pricing" && (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            <div className="rounded-xl p-4" style={{ backgroundColor: C.surface }}>
              <p className="text-sm font-semibold mb-3">Diskon Grosir Otomatis</p>
              <div className="space-y-2">
                {discountTiers.map((t, idx) => (
                  <div key={idx} className="flex items-center justify-between p-3 rounded-lg" style={{ backgroundColor: C.surfaceRaised }}>
                    <span className="text-sm">{t.range}</span>
                    <span className="font-mono-receipt text-sm" style={{ color: t.potongan ? C.acid : C.textMuted }}>
                      {t.potongan ? `-${formatRupiah(t.potongan)} / pcs` : "Tanpa diskon"}
                    </span>
                  </div>
                ))}
              </div>
              <p className="text-xs mt-3" style={{ color: C.textMuted }}>Aturan ini otomatis dihitung sistem berdasarkan total qty per invoice. Owner dapat mengubah ambang batas dan nominal di sini.</p>
            </div>

            <div className="rounded-xl p-4" style={{ backgroundColor: C.surface }}>
              <p className="text-sm font-semibold mb-3">Kupon &amp; Diskon Manual</p>
              <p className="text-xs mb-3" style={{ color: C.textMuted }}>Diskon manual (persen/nominal) hanya bisa diterapkan kasir dengan PIN Owner, atau otomatis lewat kode kupon aktif di bawah.</p>
              <div className="space-y-2">
                <CouponRow code="MERDEKA17" type="17% off" status="Aktif" />
                <CouponRow code="LANGGANAN50K" type="Rp 50.000" status="Aktif" />
                <CouponRow code="EVENTLAMA" type="10% off" status="Nonaktif" />
              </div>
              <button className="mt-3 w-full flex items-center justify-center gap-1 text-xs py-2 rounded-md border" style={{ borderColor: C.hairline, color: C.text }}>
                <Plus size={13} /> Buat Kupon Baru
              </button>
            </div>
          </div>
        )}
      </main>
    </div>
  );
}

/* =========================================================================
   SMALL UI PRIMITIVES
   ========================================================================= */
function KpiCard({ icon: Icon, label, value, highlight, warn }) {
  return (
    <div className="rounded-xl p-4" style={{ backgroundColor: C.surface }}>
      <div className="flex items-center gap-2 mb-2" style={{ color: warn ? C.accent : C.textMuted }}>
        <Icon size={15} />
        <span className="text-xs uppercase tracking-wide">{label}</span>
      </div>
      <p className="font-display text-xl" style={{ color: highlight ? C.acid : C.text }}>{value}</p>
    </div>
  );
}

function ChartCard({ title, children }) {
  return (
    <div className="rounded-xl p-4" style={{ backgroundColor: C.surface }}>
      <p className="text-sm font-semibold mb-2">{title}</p>
      {children}
    </div>
  );
}

function CouponRow({ code, type, status }) {
  const active = status === "Aktif";
  return (
    <div className="flex items-center justify-between p-3 rounded-lg" style={{ backgroundColor: C.surfaceRaised }}>
      <div>
        <p className="text-sm font-mono-receipt font-bold">{code}</p>
        <p className="text-xs" style={{ color: C.textMuted }}>{type}</p>
      </div>
      <span className="text-xs px-2 py-0.5 rounded-full" style={active ? { backgroundColor: "#16261A", color: C.acid } : { backgroundColor: C.bg, color: C.textMuted }}>
        {status}
      </span>
    </div>
  );
}

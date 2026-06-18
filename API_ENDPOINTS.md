# Mostreet POS — API Endpoint Layout

Convention: REST over JSON, `/api/v1`, JWT in `Authorization: Bearer`.
Role guard noted per endpoint — `[owner]`, `[cashier]`, or `[any]` (both roles, authenticated).
All money fields are integers in Rupiah. Timestamps are ISO 8601, displayed client-side as WIB (DD/MM/YYYY HH:mm).

## Auth
| Method | Endpoint | Role | Description |
|---|---|---|---|
| POST | `/auth/login` | any | Login dengan username + password, return JWT + role |
| POST | `/auth/logout` | any | Invalidate session/token |
| GET  | `/auth/me` | any | Profil staff yang sedang login |

## Master Data — Produk & Harga
| Method | Endpoint | Role | Description |
|---|---|---|---|
| GET | `/products/tshirt-types` | any | List bahan kaos + harga dasar |
| POST/PUT/DELETE | `/products/tshirt-types/:id` | owner | Kelola bahan kaos |
| GET | `/products/colors?tshirt_type_id=` | any | Palet warna tersedia untuk bahan tsb |
| GET | `/products/sizes` | any | Daftar ukuran + upcharge |
| GET | `/products/print-sizes` | any | Harga DTF per ukuran (A6–A2, Press) |
| GET | `/products/placements` | any | Posisi cetak (Depan/Belakang/Lengan) |
| GET | `/products/addons` | any | Daftar tambahan (logo lengan, lengan panjang, dst) |
| GET | `/products/design-complexity` | any | Simple/Normal/Hard |
| GET/PUT | `/products/discount-tiers` | owner | Lihat/ubah aturan diskon grosir otomatis |
| GET/POST/PUT | `/products/coupons` | owner | Kelola kupon manual |

## Pricing Engine (kalkulasi server-side, dipakai live oleh form kasir)
| Method | Endpoint | Role | Description |
|---|---|---|---|
| POST | `/pricing/calculate` | cashier | Input: item draft (bahan, ukuran, qty, cetak, addon, desain). Output: rincian harga + diskon tier otomatis yang berlaku |
| POST | `/pricing/validate-coupon` | cashier | Cek kode kupon valid & apakah butuh PIN owner |

## Inventory
| Method | Endpoint | Role | Description |
|---|---|---|---|
| GET | `/inventory` | any | Stok kaos polos by bahan+warna+ukuran |
| GET | `/inventory/low-stock` | owner | Item di bawah ambang minimum |
| POST | `/inventory/:id/adjust` | owner | Tambah/kurangi stok manual (restock, reject) |
| GET | `/inventory/movements?blank_id=` | owner | Riwayat keluar-masuk stok |

## Customers
| Method | Endpoint | Role | Description |
|---|---|---|---|
| GET | `/customers?search=` | any | Cari pelanggan by nama/no. HP |
| POST | `/customers` | any | Tambah pelanggan baru |

## Orders / Invoices
| Method | Endpoint | Role | Description |
|---|---|---|---|
| POST | `/orders` | cashier | Buat invoice baru (items[], discount, dp_amount, mockup_url) |
| GET | `/orders?status=&payment_status=&date_from=&date_to=` | any | List/filter invoice |
| GET | `/orders/:id` | any | Detail invoice lengkap (items, prints, addons, payments, log) |
| PATCH | `/orders/:id/status` | cashier | Update status (pending → printing → quality_check → ready_pickup → completed). Server menolak `completed` jika `remaining_balance > 0` |
| PATCH | `/orders/:id/discount` | owner | Override diskon manual (percent/fixed), butuh role owner |
| POST | `/orders/:id/mockup` | cashier | Upload file desain/mockup (multipart), tersimpan & terhubung ke invoice |
| DELETE | `/orders/:id` | owner | Batalkan invoice (status → cancelled), tidak menghapus data |

## Payments
| Method | Endpoint | Role | Description |
|---|---|---|---|
| POST | `/orders/:id/payments` | cashier | Catat pembayaran baru (`type`: dp / pelunasan / full). Trigger DB otomatis update `paid_amount`, `payment_status` |
| GET | `/orders/:id/payments` | any | Riwayat pembayaran invoice tsb |

## Invoice / Print
| Method | Endpoint | Role | Description |
|---|---|---|---|
| GET | `/orders/:id/invoice.pdf` | any | Invoice digital siap cetak/kirim (A4/letter) |
| GET | `/orders/:id/invoice/thermal?width=58\|80` | cashier | Layout struk thermal 58mm/80mm (ESC/POS-friendly HTML) |
| GET | `/orders/:id/qr` | any | QR code order_code untuk lacak status |

## Reports (Owner)
| Method | Endpoint | Role | Description |
|---|---|---|---|
| GET | `/reports/revenue/daily?date=` | owner | Omzet harian |
| GET | `/reports/revenue/monthly?month=` | owner | Omzet bulanan |
| GET | `/reports/profit/monthly?month=` | owner | Laba bersih (omzet − biaya operasional) |
| GET | `/reports/expenses?month=` | owner | Daftar biaya operasional |
| POST | `/expenses` | owner | Catat biaya baru |
| GET | `/reports/best-sellers?period=` | owner | Bahan/warna/teknik cetak terpopuler |

## Staff Management (Owner)
| Method | Endpoint | Role | Description |
|---|---|---|---|
| GET | `/staff` | owner | List staf + role |
| POST | `/staff` | owner | Tambah kasir/staf baru |
| PUT | `/staff/:id` | owner | Edit data/role/status aktif |
| DELETE | `/staff/:id` | owner | Nonaktifkan staf |

---

### Notes
- **Atomic cart**: cashier app keeps cart state client-side (see `CashierDashboard` component); `/pricing/calculate` is debounced (~150ms) and idempotent so rapid input doesn't desync the live receipt preview from server truth before final `/orders` submit.
- **Completed lock**: enforced both at DB level (`chk_completed_must_be_paid` constraint) and API level — defense in depth.
- **Audit**: every status change writes to `order_status_log`; every payment writes to `payments` (immutable, append-only — corrections are new rows, not edits).

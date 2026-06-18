-- =====================================================================
-- MOSTREET APPAREL — POS DATABASE SCHEMA
-- Target: PostgreSQL 15+ (Supabase). Currency stored as INTEGER (Rupiah,
-- no decimals) to avoid float rounding errors. All "_price"/"_amount"
-- columns are in whole Rupiah.
-- =====================================================================

create extension if not exists "pgcrypto"; -- for gen_random_uuid()

-- ---------------------------------------------------------------------
-- 1. AUTH & STAFF
-- ---------------------------------------------------------------------

create type user_role as enum ('owner', 'cashier');

create table roles_ref (
  role        user_role primary key,
  description text
);
insert into roles_ref values
  ('owner',   'Akses penuh: keuangan, stok, staf, aturan harga'),
  ('cashier', 'Input transaksi, kelola status pesanan, cetak struk');

create table staff (
  id            uuid primary key default gen_random_uuid(),
  full_name     text not null,
  username      text not null unique,
  password_hash text not null,                 -- bcrypt/argon2 hash, never plaintext
  role          user_role not null default 'cashier',
  phone         text,
  is_active     boolean not null default true,
  created_at    timestamptz not null default now()
);

-- ---------------------------------------------------------------------
-- 2. PRODUCT MASTER DATA (mirrors Mostreet's physical price list)
-- ---------------------------------------------------------------------

-- Kain / bahan kaos: Cotton Combed 30'S, 24'S, 20'S, Boxy 16'S, Oversize, etc.
create table tshirt_types (
  id          uuid primary key default gen_random_uuid(),
  name        text not null,                    -- "Cotton Combed 30'S"
  category    text not null check (category in ('dewasa','anak')),
  base_price  integer not null check (base_price >= 0), -- harga polos dasar
  is_active   boolean not null default true
);

-- Warna kain tersedia (beda fabric punya palet beda — lihat junction table)
create table colors (
  id        uuid primary key default gen_random_uuid(),
  name      text not null unique,                -- "Hitam", "Biru Benhur", dst
  hex_code  text                                  -- untuk swatch UI, opsional
);

-- Warna mana yang tersedia untuk bahan mana (24'S punya palet lebih sedikit dari 30'S)
create table tshirt_type_colors (
  tshirt_type_id uuid references tshirt_types(id) on delete cascade,
  color_id       uuid references colors(id) on delete cascade,
  primary key (tshirt_type_id, color_id)
);

-- Ukuran + biaya tambahan (S–XL = 0, 2XL = +5K, dst.)
create table sizes (
  id        uuid primary key default gen_random_uuid(),
  label     text not null unique,                -- S, M, L, XL, 2XL...
  upcharge  integer not null default 0,
  sort_order smallint not null default 0
);

-- Teknik sablon: DTF, DTG, Rubber
create table printing_techniques (
  id    uuid primary key default gen_random_uuid(),
  name  text not null unique
);

-- Ukuran area cetak DTF & harganya: Press, A6, A5, A4, A3, A3+, A2
create table print_sizes (
  id    uuid primary key default gen_random_uuid(),
  name  text not null unique,
  price integer not null check (price >= 0)
);

-- Posisi cetak: Depan, Belakang, Lengan Kiri, Lengan Kanan
create table placements (
  id   uuid primary key default gen_random_uuid(),
  name text not null unique
);

-- Tambahan lain: Logo Lengan 1/2, Lengan Panjang, Strip Lengan, dst.
create table addons (
  id    uuid primary key default gen_random_uuid(),
  name  text not null unique,
  price integer not null check (price >= 0)
);

-- Tingkat kerumitan desain custom: Simple/Normal/Hard
create table design_complexity (
  id    uuid primary key default gen_random_uuid(),
  name  text not null unique,
  price integer not null check (price >= 0)
);

-- Tier diskon kuantitas otomatis (berlaku per item identik dalam 1 invoice)
create table discount_tiers (
  id              uuid primary key default gen_random_uuid(),
  min_qty         integer not null,
  max_qty         integer,                       -- null = tak terbatas (100+)
  discount_per_pc integer not null check (discount_per_pc >= 0)
);
insert into discount_tiers (min_qty, max_qty, discount_per_pc) values
  (1,   11,  0),
  (12,  35,  2000),
  (36,  99,  3000),
  (100, null, 5000);

-- Kupon manual (dipakai owner ATAU dimasukkan kode oleh kasir)
create table coupons (
  id                uuid primary key default gen_random_uuid(),
  code              text not null unique,
  discount_type     text not null check (discount_type in ('percentage','fixed')),
  discount_value    integer not null,             -- persen (0-100) atau rupiah flat
  requires_owner_pin boolean not null default false,
  is_active         boolean not null default true,
  valid_until       timestamptz,
  created_by        uuid references staff(id)
);

-- ---------------------------------------------------------------------
-- 3. INVENTORY (kaos blank by bahan + warna + ukuran)
-- ---------------------------------------------------------------------

create table inventory_blanks (
  id              uuid primary key default gen_random_uuid(),
  tshirt_type_id  uuid not null references tshirt_types(id),
  color_id        uuid not null references colors(id),
  size_id         uuid not null references sizes(id),
  stock_qty       integer not null default 0 check (stock_qty >= 0),
  min_stock_alert integer not null default 5,
  updated_at      timestamptz not null default now(),
  unique (tshirt_type_id, color_id, size_id)
);

create table inventory_movements (
  id          uuid primary key default gen_random_uuid(),
  blank_id    uuid not null references inventory_blanks(id),
  change_qty  integer not null,                  -- + masuk stok, - keluar (terjual/rusak)
  reason      text not null,                      -- 'restock','sale','reject','adjustment'
  order_id    uuid,                               -- diisi jika reason = 'sale'
  created_by  uuid references staff(id),
  created_at  timestamptz not null default now()
);

-- ---------------------------------------------------------------------
-- 4. CUSTOMERS
-- ---------------------------------------------------------------------

create table customers (
  id         uuid primary key default gen_random_uuid(),
  name       text not null,
  phone      text,
  address    text,
  created_at timestamptz not null default now()
);

-- ---------------------------------------------------------------------
-- 5. ORDERS / INVOICES
-- ---------------------------------------------------------------------

create type order_status as enum ('pending','printing','quality_check','ready_pickup','completed','cancelled');
create type payment_status as enum ('unpaid','half_paid','paid');
create type payment_method as enum ('cash','transfer','qris','debit');

create table orders (
  id                uuid primary key default gen_random_uuid(),
  order_code        text not null unique,          -- "MST-260618-0007" (untuk QR & cetak)
  customer_id       uuid references customers(id),
  cashier_id        uuid not null references staff(id),

  status            order_status not null default 'pending',
  payment_status    payment_status not null default 'unpaid',

  subtotal          integer not null default 0,     -- sebelum diskon
  discount_amount   integer not null default 0,
  discount_source   text check (discount_source in ('auto_tier','manual_percent','manual_fixed','coupon')),
  coupon_id         uuid references coupons(id),
  design_fee_total  integer not null default 0,

  total             integer not null default 0,     -- subtotal - discount + design_fee
  dp_amount         integer not null default 0,      -- uang muka diterima saat order dibuat
  paid_amount        integer not null default 0,     -- total seluruh pembayaran yang sudah masuk
  remaining_balance integer generated always as (total - paid_amount) stored,

  mockup_url        text,                            -- link file desain/mockup customer
  notes             text,

  created_at        timestamptz not null default now(),
  updated_at        timestamptz not null default now(),
  picked_up_at      timestamptz,

  constraint chk_total_breakdown check (total = subtotal - discount_amount + design_fee_total),
  -- Tidak boleh "completed" jika masih ada sisa tagihan
  constraint chk_completed_must_be_paid check (
    status <> 'completed' or remaining_balance <= 0
  )
);

create index idx_orders_status on orders(status);
create index idx_orders_payment_status on orders(payment_status);
create index idx_orders_created_at on orders(created_at desc);

-- Tiap baris = satu konfigurasi kaos (bahan+warna+ukuran+qty) dalam 1 invoice
create table order_items (
  id                  uuid primary key default gen_random_uuid(),
  order_id            uuid not null references orders(id) on delete cascade,
  tshirt_type_id      uuid not null references tshirt_types(id),
  color_id            uuid not null references colors(id),
  size_id             uuid not null references sizes(id),
  printing_technique_id uuid references printing_techniques(id),
  qty                 integer not null check (qty > 0),
  unit_base_price     integer not null,            -- harga kaos + upcharge ukuran (sebelum cetak/addon)
  line_subtotal       integer not null              -- (unit_base_price + cetak + addon) * qty
);

-- Cetakan per item (bisa lebih dari satu posisi: depan + belakang)
create table order_item_prints (
  id              uuid primary key default gen_random_uuid(),
  order_item_id   uuid not null references order_items(id) on delete cascade,
  print_size_id   uuid not null references print_sizes(id),
  placement_id    uuid not null references placements(id),
  design_complexity_id uuid references design_complexity(id),
  price           integer not null
);

-- Tambahan per item (lengan panjang, logo lengan, dst.)
create table order_item_addons (
  id            uuid primary key default gen_random_uuid(),
  order_item_id uuid not null references order_items(id) on delete cascade,
  addon_id      uuid not null references addons(id),
  price         integer not null
);

-- ---------------------------------------------------------------------
-- 6. PAYMENTS (mendukung DP + pelunasan, multi-cicilan jika perlu)
-- ---------------------------------------------------------------------

create table payments (
  id           uuid primary key default gen_random_uuid(),
  order_id     uuid not null references orders(id) on delete cascade,
  amount       integer not null check (amount > 0),
  method       payment_method not null,
  payment_type text not null check (payment_type in ('dp','pelunasan','full')),
  received_by  uuid not null references staff(id),
  paid_at      timestamptz not null default now()
);

-- Trigger: setiap kali payment baru masuk, update orders.paid_amount & payment_status
create or replace function fn_apply_payment() returns trigger as $$
begin
  update orders
    set paid_amount = paid_amount + NEW.amount,
        updated_at  = now()
  where id = NEW.order_id;

  update orders
    set payment_status = case
      when remaining_balance <= 0 then 'paid'
      when paid_amount > 0 then 'half_paid'
      else 'unpaid'
    end
  where id = NEW.order_id;

  return NEW;
end;
$$ language plpgsql;

create trigger trg_apply_payment
  after insert on payments
  for each row execute function fn_apply_payment();

-- ---------------------------------------------------------------------
-- 7. STATUS HISTORY (audit trail untuk setiap perubahan status pesanan)
-- ---------------------------------------------------------------------

create table order_status_log (
  id          uuid primary key default gen_random_uuid(),
  order_id    uuid not null references orders(id) on delete cascade,
  status      order_status not null,
  changed_by  uuid not null references staff(id),
  note        text,
  changed_at  timestamptz not null default now()
);

-- ---------------------------------------------------------------------
-- 8. EXPENSES (untuk kalkulasi laba bersih Owner: pendapatan - biaya bahan - operasional)
-- ---------------------------------------------------------------------

create table expenses (
  id          uuid primary key default gen_random_uuid(),
  category    text not null,                       -- 'bahan_baku','listrik','gaji','lainnya'
  amount      integer not null check (amount > 0),
  note        text,
  expense_date date not null default current_date,
  created_by  uuid references staff(id),
  created_at  timestamptz not null default now()
);

-- ---------------------------------------------------------------------
-- 9. REPORTING VIEWS (dipakai Owner Dashboard)
-- ---------------------------------------------------------------------

create view v_daily_revenue as
select
  date(created_at) as tanggal,
  count(*) as jumlah_invoice,
  sum(total) as total_penjualan,
  sum(paid_amount) as total_diterima
from orders
where status <> 'cancelled'
group by date(created_at)
order by tanggal desc;

create view v_monthly_revenue as
select
  date_trunc('month', created_at) as bulan,
  sum(total) as total_penjualan,
  sum(discount_amount) as total_diskon
from orders
where status <> 'cancelled'
group by date_trunc('month', created_at)
order by bulan desc;

create view v_net_profit_monthly as
select
  r.bulan,
  r.total_penjualan,
  coalesce(e.total_biaya, 0) as total_biaya,
  r.total_penjualan - coalesce(e.total_biaya, 0) as laba_bersih
from v_monthly_revenue r
left join (
  select date_trunc('month', expense_date) as bulan, sum(amount) as total_biaya
  from expenses
  group by date_trunc('month', expense_date)
) e on e.bulan = r.bulan;

create view v_low_stock as
select b.id, t.name as bahan, c.name as warna, s.label as ukuran,
       b.stock_qty, b.min_stock_alert
from inventory_blanks b
join tshirt_types t on t.id = b.tshirt_type_id
join colors c on c.id = b.color_id
join sizes s on s.id = b.size_id
where b.stock_qty <= b.min_stock_alert;

-- ---------------------------------------------------------------------
-- 10. SEED: master data sesuai price list Mostreet 2026
-- ---------------------------------------------------------------------

insert into tshirt_types (name, category, base_price) values
  ('Cotton Combed 30''S', 'dewasa', 38000),
  ('Cotton Combed 24''S', 'dewasa', 42000),
  ('Cotton Combed 20''S', 'dewasa', 50000),
  ('Boxy B/W 16''S',      'dewasa', 72000),
  ('Oversize 24''S',      'dewasa', 58000),
  ('XS-S 30''S',          'dewasa', 32000),
  ('2-12 Tahun 30''S',    'anak',   28000);

insert into sizes (label, upcharge, sort_order) values
  ('XS', 0, 1), ('S', 0, 2), ('M', 0, 3), ('L', 0, 4), ('XL', 0, 5),
  ('2XL', 5000, 6), ('3XL', 10000, 7), ('4XL', 15000, 8), ('5XL', 20000, 9);

insert into printing_techniques (name) values ('DTF'), ('DTG'), ('Rubber');

insert into print_sizes (name, price) values
  ('Press', 3000), ('A6', 6000), ('A5', 8000), ('A4', 12000),
  ('A3', 18000), ('A3+', 22000), ('A2', 25000);

insert into placements (name) values ('Depan'), ('Belakang'), ('Lengan Kiri'), ('Lengan Kanan');

insert into addons (name, price) values
  ('Logo Lengan 1', 3000), ('Logo Lengan 2', 5000),
  ('Sablon Strip Lengan Panjang', 16000),
  ('Lengan 3/4', 10000), ('Lengan 7/8', 10000),
  ('Lengan Panjang', 10000), ('Lengan Panjang Anak', 7000);

insert into design_complexity (name, price) values
  ('Simple', 5000), ('Normal', 20000), ('Hard', 35000);

insert into colors (name) values
  ('Hitam'),('Putih'),('Abu Misty'),('Abu Tua'),('Abu Muda'),('Merah'),('Maroon'),
  ('Teracota'),('Pink'),('Fanta'),('Navy'),('Biru Turkis'),('Biru Benhur'),('Biru Muda'),
  ('Hijau Army'),('Hijau Botol'),('Hijau Stabilo'),('Hijau Tosca'),('Hijau Fuji'),('Mustard'),
  ('Kuning Kenari'),('Orange'),('Ungu'),('Cream'),('Coklat'),('Lilac'),('Hijau Sage'),
  ('Khaki'),('Dusty Pink'),('Salem'),('Denim'),('Almond'),('Hijau Mint'),('Rasberry'),
  ('Biru Langit'),('Coklat Polisi'),('Wood'),('Burgundy'),('Forest Green'),('Dusty Red');

-- =====================================================================
-- END OF SCHEMA
-- =====================================================================

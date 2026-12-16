/**
 * Catalog filter model, shared by the server page and the client filter panel.
 *
 * URL keys keep the old site's names (sellOrRent, city, propertyType, minPrice,
 * maxPrice, itemsPerPage, isGrid) so links and bookmarks from the old site still
 * work, including the old Russian values ("Покупка", "Апартаменты").
 */

export type Deal = "Sell" | "Rent";
export type RoomKey = "studio" | "1" | "2" | "3" | "4";
export type SortKey = "new" | "price-asc" | "price-desc" | "area-desc";
/** grid: cards; list: wide rows (desktop); small: two compact columns (phones) */
export type ViewMode = "grid" | "list" | "small";

export const ROOM_KEYS: RoomKey[] = ["studio", "1", "2", "3", "4"];
export const SORT_KEYS: SortKey[] = ["new", "price-asc", "price-desc", "area-desc"];
/** One feed batch. The old "items per page" choice is gone; old ?itemsPerPage= links still open. */
export const PER_PAGE_OPTIONS = [24] as const;
export type PerPage = (typeof PER_PAGE_OPTIONS)[number];

export type Filters = {
  deal?: Deal;
  city?: string;
  type?: string;
  minPrice?: number;
  maxPrice?: number;
  minArea?: number;
  maxArea?: number;
  rooms: RoomKey[];
  sort: SortKey;
  page: number;
  perPage: PerPage;
  view: ViewMode;
};

export type IndexItem = {
  id: string;
  createdAt: string;
  price: number | null;
  area: number | null;
  city: string | null;
  type: string | null;
  deal: string | null;
  rooms: RoomKey | null;
};

export const EMPTY_FILTERS: Filters = {
  rooms: [],
  sort: "new",
  page: 1,
  perPage: 24,
  view: "grid",
};

/** Old Russian labels the old site wrote into the URL. */
const LEGACY_VALUES: Record<string, string> = {
  Покупка: "Sell",
  Продажа: "Sell",
  Buy: "Sell",
  Аренда: "Rent",
  Вилла: "Villa",
  Апартаменты: "Apartment",
  Дом: "House",
  Земля: "Land",
};

const ALL_VALUES = new Set(["", "all", "все", "вся"]);

type Params = Record<string, string | string[] | undefined> | URLSearchParams;

function read(params: Params, key: string): string | undefined {
  const raw = params instanceof URLSearchParams ? params.get(key) ?? undefined : params[key];
  const v = Array.isArray(raw) ? raw[0] : raw;
  if (v == null) return undefined;
  const t = v.trim();
  return ALL_VALUES.has(t.toLowerCase()) ? undefined : t;
}

function num(v: string | undefined): number | undefined {
  if (v == null) return undefined;
  const n = Number(v.replace(/[\s,€]/g, ""));
  return Number.isFinite(n) && n > 0 ? n : undefined;
}

export function parseFilters(params: Params): Filters {
  const dealRaw = read(params, "sellOrRent");
  const dealNorm = dealRaw ? LEGACY_VALUES[dealRaw] ?? dealRaw : undefined;
  const deal: Deal | undefined =
    dealNorm?.toLowerCase() === "sell" ? "Sell" : dealNorm?.toLowerCase() === "rent" ? "Rent" : undefined;

  const typeRaw = read(params, "propertyType");
  const type = typeRaw ? LEGACY_VALUES[typeRaw] ?? typeRaw : undefined;

  let maxPrice = num(read(params, "maxPrice"));
  // The old price slider always wrote its upper bound into the URL (1 500 000 for
  // sale, 2 000 for rent). That bound meant "no limit" to the visitor.
  if (maxPrice === 1500000 || (maxPrice === 2000 && deal === "Rent")) maxPrice = undefined;

  const roomsRaw = read(params, "rooms");
  const rooms = roomsRaw
    ? (roomsRaw.split(",").map((s) => s.trim()) as RoomKey[]).filter((r, i, a) => ROOM_KEYS.includes(r) && a.indexOf(r) === i)
    : [];

  const sortRaw = read(params, "sort") as SortKey | undefined;
  const pageRaw = Number(read(params, "page"));

  return {
    deal,
    city: read(params, "city"),
    type,
    minPrice: num(read(params, "minPrice")),
    maxPrice,
    minArea: num(read(params, "minArea")),
    maxArea: num(read(params, "maxArea")),
    rooms: ROOM_KEYS.filter((r) => rooms.includes(r)),
    sort: sortRaw && SORT_KEYS.includes(sortRaw) ? sortRaw : "new",
    page: Number.isInteger(pageRaw) && pageRaw > 1 ? pageRaw : 1,
    perPage: 24,
    view: read(params, "isGrid") === "false" ? "list" : read(params, "view") === "small" ? "small" : "grid",
  };
}

/** Canonical query string: only what differs from the defaults, English values. */
export function filtersToQuery(f: Filters, opts: { page?: boolean } = { page: true }): string {
  const q = new URLSearchParams();
  if (f.deal) q.set("sellOrRent", f.deal);
  if (f.city) q.set("city", f.city);
  if (f.type) q.set("propertyType", f.type);
  if (f.minPrice) q.set("minPrice", String(f.minPrice));
  if (f.maxPrice) q.set("maxPrice", String(f.maxPrice));
  if (f.minArea) q.set("minArea", String(f.minArea));
  if (f.maxArea) q.set("maxArea", String(f.maxArea));
  if (f.rooms.length) q.set("rooms", f.rooms.join(","));
  if (f.sort !== "new") q.set("sort", f.sort);
  if (f.view === "list") q.set("isGrid", "false");
  if (f.view === "small") q.set("view", "small");
  if (opts.page !== false && f.page > 1) q.set("page", String(f.page));
  const s = q.toString();
  return s ? `?${s}` : "";
}

export function activeFilterCount(f: Filters): number {
  return (
    (f.deal ? 1 : 0) +
    (f.city ? 1 : 0) +
    (f.type ? 1 : 0) +
    (f.minPrice || f.maxPrice ? 1 : 0) +
    (f.minArea || f.maxArea ? 1 : 0) +
    (f.rooms.length ? 1 : 0)
  );
}

/** "1+1" -> "1", "2+1+2" -> "2", "Studio"/"open space"/"Студия" -> "studio", "20" -> "4". */
export function roomKey(rooms: string | null | undefined): RoomKey | null {
  const s = (rooms ?? "").trim().toLowerCase();
  if (!s) return null;
  if (/^(studio|open|студ|cтуд|свобод)/.test(s)) return "studio";
  const m = /^(\d+)/.exec(s);
  if (!m) return null;
  const n = Number(m[1]);
  if (n >= 4) return "4";
  if (n >= 1) return String(n) as RoomKey;
  return null;
}

const eq = (a: string | null | undefined, b: string) => (a ?? "").trim().toLowerCase() === b.trim().toLowerCase();

type Facet = "deal" | "city" | "type" | "rooms" | "price" | "area";

export function matches(item: IndexItem, f: Filters, skip?: Facet): boolean {
  if (skip !== "deal" && f.deal && !eq(item.deal, f.deal)) return false;
  if (skip !== "city" && f.city && !eq(item.city, f.city)) return false;
  if (skip !== "type" && f.type && !eq(item.type, f.type)) return false;
  if (skip !== "price") {
    if (f.minPrice && !(item.price != null && item.price >= f.minPrice)) return false;
    if (f.maxPrice && !(item.price != null && item.price <= f.maxPrice)) return false;
  }
  if (skip !== "area") {
    if (f.minArea && !(item.area != null && item.area >= f.minArea)) return false;
    if (f.maxArea && !(item.area != null && item.area <= f.maxArea)) return false;
  }
  if (skip !== "rooms" && f.rooms.length && !(item.rooms && f.rooms.includes(item.rooms))) return false;
  return true;
}

function cmpNullsLast(a: number | null, b: number | null, dir: 1 | -1): number {
  if (a == null && b == null) return 0;
  if (a == null) return 1;
  if (b == null) return -1;
  return (a - b) * dir;
}

export function sortItems(items: IndexItem[], sort: SortKey): IndexItem[] {
  const byNew = (a: IndexItem, b: IndexItem) => (a.createdAt < b.createdAt ? 1 : a.createdAt > b.createdAt ? -1 : 0);
  const out = [...items];
  switch (sort) {
    case "price-asc":
      return out.sort((a, b) => cmpNullsLast(a.price, b.price, 1) || byNew(a, b));
    case "price-desc":
      return out.sort((a, b) => cmpNullsLast(a.price, b.price, -1) || byNew(a, b));
    case "area-desc":
      return out.sort((a, b) => cmpNullsLast(a.area, b.area, -1) || byNew(a, b));
    default:
      return out.sort(byNew);
  }
}

export function runCatalog(index: IndexItem[], f: Filters) {
  const filtered = sortItems(index.filter((i) => matches(i, f)), f.sort);
  const total = filtered.length;
  const totalPages = Math.max(1, Math.ceil(total / f.perPage));
  const page = Math.min(f.page, totalPages);
  const pageItems = filtered.slice((page - 1) * f.perPage, page * f.perPage);
  return { total, totalPages, page, pageIds: pageItems.map((i) => i.id) };
}

export type FacetCounts = {
  deal: Record<string, number>;
  city: Record<string, number>;
  type: Record<string, number>;
  rooms: Record<string, number>;
};

/** Counts for each option with every other filter applied (what you'd get by picking it). */
export function facetCounts(index: IndexItem[], f: Filters): FacetCounts {
  const out: FacetCounts = { deal: {}, city: {}, type: {}, rooms: {} };
  const bump = (rec: Record<string, number>, key: string | null) => {
    if (key) rec[key] = (rec[key] ?? 0) + 1;
  };
  for (const i of index) {
    if (matches(i, f, "deal")) bump(out.deal, i.deal);
    if (matches(i, f, "city")) bump(out.city, i.city);
    if (matches(i, f, "type")) bump(out.type, i.type);
    if (matches(i, f, "rooms")) bump(out.rooms, i.rooms);
  }
  return out;
}

export type Range = { min?: number; max?: number };

export const PRICE_PRESETS: Record<"any" | Deal, Range[]> = {
  any: [{ max: 50000 }, { min: 50000, max: 100000 }, { min: 100000, max: 150000 }, { min: 150000, max: 250000 }, { min: 250000, max: 500000 }, { min: 500000 }],
  Sell: [{ max: 50000 }, { min: 50000, max: 100000 }, { min: 100000, max: 150000 }, { min: 150000, max: 250000 }, { min: 250000, max: 500000 }, { min: 500000 }],
  Rent: [{ max: 500 }, { min: 500, max: 800 }, { min: 800, max: 1200 }, { min: 1200, max: 2000 }, { min: 2000 }],
};

export const AREA_PRESETS: Range[] = [{ max: 50 }, { min: 50, max: 80 }, { min: 80, max: 120 }, { min: 120, max: 200 }, { min: 200 }];

/** Compact tuple form of the index for the client: [price, area, city, type, deal, rooms, createdAt]. */
export type CompactItem = [number | null, number | null, string | null, string | null, string | null, RoomKey | null, string];

export function toCompact(items: IndexItem[]): CompactItem[] {
  return items.map((i) => [i.price, i.area, i.city, i.type, i.deal, i.rooms, i.createdAt]);
}

export function fromCompact(items: CompactItem[]): IndexItem[] {
  return items.map(([price, area, city, type, deal, rooms, createdAt], n) => ({ id: String(n), price, area, city, type, deal, rooms, createdAt }));
}

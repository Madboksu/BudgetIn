import { ROUTES } from "@/lib/routes";
import type {
  ActionLink,
  DailyPricesSnapshot,
  HeroContentData,
  HeroStatItem,
  NavLinkItem,
} from "@/types/landing";

export const NAV_LINKS: readonly NavLinkItem[] = [
  { label: "Home", href: ROUTES.home },
  { label: "Ingredient Prices", href: ROUTES.prices },
  { label: "Recipes", href: ROUTES.recipes },
];

export const NAV_ACTIONS: {
  readonly login: ActionLink;
  readonly createMenu: ActionLink;
} = {
  login: { label: "Login", href: ROUTES.login },
  createMenu: { label: "Buat Menu", href: ROUTES.planner },
};

export const SEARCH_PLACEHOLDER = "Search • Check prices or find a recipe...";

export const HERO_CONTENT: HeroContentData = {
  headlinePrefix: "Ready to cook smart",
  headlineLead: "on your",
  headlineAccent: "daily budget?",
  descriptionLines: [
    "Susun sarapan, siang & malam sesuai budget harianmu.",
    "Data harga resmi SISKAPERBAPO + kontribusi warga lokal.",
  ],
  primaryCta: {
    label: "Let's Cook Now",
    href: ROUTES.planner,
  },
  secondaryCta: {
    label: "Cek Harga Bahan",
    href: ROUTES.prices,
  },
  visual: {
    src: "/images/hero-placeholder.svg",
    alt: "Ilustrasi dummy perencanaan menu harian hemat BudgetIn",
    width: 600,
    height: 440,
  },
};

export const HERO_STATS: readonly HeroStatItem[] = [
  {
    id: "alternatives",
    value: "5 Alternatif",
    label: "Paket 3 waktu makan / hari",
    accent: "brand",
  },
  {
    id: "official-source",
    value: "SISKAPERBAPO",
    label: "Data harga resmi Jawa Timur",
    accent: "neutral",
  },
  {
    id: "community-reports",
    value: "+1.240 Laporan",
    label: "Kontribusi harga tervalidasi",
    accent: "neutral",
  },
];

export const DAILY_PRICES_MOCK: DailyPricesSnapshot = {
  titlePrefix: "Harga Bahan Pangan Hari Ini",
  regionName: "Surabaya",
  observedDateLabel: "07 Des 2026",
  viewAllAction: {
    label: "Lihat Semua & Lapor Harga",
    href: ROUTES.prices,
  },
  items: [
    {
      id: "beras-medium",
      ingredientName: "Beras Medium",
      price: 15800,
      unit: "kg",
      sourceType: "official",
      sourceLabel: "Resmi SISKAPERBAPO",
      trendDirection: "stable",
      trendPercent: 0,
    },
    {
      id: "telur-ayam-ras",
      ingredientName: "Telur Ayam Ras",
      price: 28500,
      unit: "kg",
      sourceType: "official",
      sourceLabel: "Resmi SISKAPERBAPO",
      trendDirection: "down",
      trendPercent: -1.2,
    },
    {
      id: "minyak-goreng",
      ingredientName: "Minyak Goreng",
      price: 17000,
      unit: "L",
      sourceType: "official",
      sourceLabel: "Resmi SISKAPERBAPO",
      trendDirection: "stable",
      trendPercent: 0,
    },
    {
      id: "cabai-rawit",
      ingredientName: "Cabai Rawit",
      price: 40000,
      unit: "kg",
      sourceType: "community",
      sourceLabel: "Kontribusi Warga",
      marketName: "Psr Wonokromo",
      isVerified: true,
      isHighlighted: true,
    },
    {
      id: "bawang-merah",
      ingredientName: "Bawang Merah",
      price: 34000,
      unit: "kg",
      sourceType: "official",
      sourceLabel: "Resmi SISKAPERBAPO",
      trendDirection: "up",
      trendPercent: 2.1,
    },
  ],
};

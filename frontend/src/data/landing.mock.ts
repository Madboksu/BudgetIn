import { ROUTES } from "@/lib/routes";
import type {
  ActionLink,
  FeaturedRecipe,
  FooterColumn,
  HeroContentData,
  IngredientPricesSectionData,
  NavLinkItem,
  RecipeFilterTab,
  RecipeInspirationItem,
} from "@/types/landing";

export const NAV_LINKS: readonly NavLinkItem[] = [
  { label: "Home", href: ROUTES.home },
  { label: "Ingredient Prices", href: ROUTES.prices },
  { label: "Recipes", href: ROUTES.recipes },
];

export const HEADER_ACTIONS: {
  readonly account: ActionLink;
} = {
  account: { label: "Masuk", href: ROUTES.login },
};

export const SEARCH_PLACEHOLDER = "Cari harga bahan atau resep...";

export const HERO_CONTENT: HeroContentData = {
  headlineStart: "Ready to",
  headlineHighlight: "cook",
  headlineEnd: "something?",
  descriptionLines: [
    "Rencanakan menu masakan sesuai budget belanja hari ini.",
    "Mudah, hemat, dan praktis untuk 1x masak.",
  ],
  primaryCta: {
    label: "Let's Cook",
    href: ROUTES.recipes,
  },
};

export const FEATURED_RECIPES: readonly FeaturedRecipe[] = [
  {
    id: "rawon-daging-sapi",
    badge: "Selection of the Day",
    title: "Rawon Daging Sapi Gurih",
    estimatedCost: 32000,
    durationMinutes: 35,
    servings: 3,
    imageSrc: "/images/landing/recipe-rawon.svg",
    imageAlt: "Ilustrasi semangkuk Rawon Daging Sapi Gurih dengan telur asin dan tauge",
    href: ROUTES.recipes,
  },
  {
    id: "soto-ayam-lamongan",
    badge: "Favorit Hemat",
    title: "Soto Ayam Lamongan Koya",
    estimatedCost: 26500,
    durationMinutes: 30,
    servings: 3,
    imageSrc: "/images/landing/recipe-soto.svg",
    imageAlt: "Ilustrasi semangkuk Soto Ayam Lamongan kuah kuning hangat",
    href: ROUTES.recipes,
  },
  {
    id: "pecel-sayur-komplit",
    badge: "Menu Cepat",
    title: "Nasi Pecel Sayur & Tempe",
    estimatedCost: 18500,
    durationMinutes: 15,
    servings: 2,
    imageSrc: "/images/landing/recipe-pecel.svg",
    imageAlt: "Ilustrasi sepiring Nasi Pecel Sayur dengan bumbu kacang dan tempe",
    href: ROUTES.recipes,
  },
  {
    id: "tahu-telor-surabaya",
    badge: "Budget Friendly",
    title: "Tahu Telor Bumbu Petis",
    estimatedCost: 16000,
    durationMinutes: 15,
    servings: 2,
    imageSrc: "/images/landing/recipe-tahu-telor.svg",
    imageAlt: "Ilustrasi sepiring Tahu Telor Surabaya dengan saus petis dan tauge",
    href: ROUTES.recipes,
  },
];

export const INGREDIENT_PRICES_DATA: IngredientPricesSectionData = {
  title: "Pantau Harga Bahan Terkini",
  regionName: "Surabaya",
  subtitle: "Update hari ini • pasar sekitar",
  viewAllAction: {
    label: "Lihat Semua Bahan",
    href: ROUTES.prices,
  },
  items: [
    {
      id: "beras-medium",
      name: "Beras Medium",
      unitLabel: "1 Kg",
      price: 14500,
      deltaStatus: "down",
      deltaAmount: 300,
      imageSrc: "/images/landing/ing-beras.svg",
      imageAlt: "Ilustrasi karung beras putih medium",
    },
    {
      id: "telur-ayam",
      name: "Telur Ayam",
      unitLabel: "1 Kg",
      price: 27200,
      deltaStatus: "up",
      deltaAmount: 500,
      imageSrc: "/images/landing/ing-telur.svg",
      imageAlt: "Ilustrasi keranjang telur ayam ras segar",
    },
    {
      id: "daging-ayam",
      name: "Daging Ayam",
      unitLabel: "1 Kg",
      price: 35000,
      deltaStatus: "stable",
      deltaAmount: 0,
      imageSrc: "/images/landing/ing-ayam.svg",
      imageAlt: "Ilustrasi potongan daging ayam segar di talenan",
    },
    {
      id: "cabai-rawit",
      name: "Cabai Rawit",
      unitLabel: "100g",
      price: 8000,
      deltaStatus: "up",
      deltaAmount: 1200,
      imageSrc: "/images/landing/ing-cabai.svg",
      imageAlt: "Ilustrasi mangkuk cabai rawit merah segar",
    },
    {
      id: "minyak-goreng",
      name: "Minyak Goreng",
      unitLabel: "1L",
      price: 16500,
      deltaStatus: "down",
      deltaAmount: 200,
      imageSrc: "/images/landing/ing-minyak.svg",
      imageAlt: "Ilustrasi botol minyak goreng kemasan 1 liter",
    },
  ],
};

export const RECIPE_INSPIRATION_HEADING = "Inspirasi Menu Hemat Hari Ini";

export const RECIPE_FILTER_TABS: readonly RecipeFilterTab[] = [
  { id: "all", label: "Semua" },
  { id: "under-25k", label: "Di bawah Rp 25rb" },
  { id: "25k-50k", label: "Rp 25rb - Rp 50rb" },
  { id: "quick", label: "Cepat Masak" },
];

export const RECIPE_INSPIRATIONS: readonly RecipeInspirationItem[] = [
  {
    id: "sayur-lodeh-tempe",
    title: "Sayur Lodeh & Tempe Goreng",
    durationMinutes: 20,
    servings: 2,
    estimatedCost: 21000,
    imageSrc: "/images/landing/dish-lodeh.svg",
    imageAlt: "Ilustrasi semangkuk Sayur Lodeh dan Tempe Goreng renyah",
    href: ROUTES.recipes,
  },
  {
    id: "ayam-kecap-pedas",
    title: "Ayam Kecap Pedas",
    durationMinutes: 25,
    servings: 3,
    estimatedCost: 38500,
    imageSrc: "/images/landing/dish-ayam-kecap.svg",
    imageAlt: "Ilustrasi sepiring Ayam Kecap Pedas dengan irisan cabai",
    href: ROUTES.recipes,
  },
  {
    id: "tumis-kangkung-telur",
    title: "Tumis Kangkung & Telur Dadar",
    durationMinutes: 15,
    servings: 2,
    estimatedCost: 16000,
    imageSrc: "/images/landing/dish-kangkung.svg",
    imageAlt: "Ilustrasi Tumis Kangkung segar dan Telur Dadar keemasan",
    href: ROUTES.recipes,
  },
  {
    id: "sop-bakso-sosis",
    title: "Sop Bakso Sosis",
    durationMinutes: 20,
    servings: 3,
    estimatedCost: 29000,
    imageSrc: "/images/landing/dish-sop-bakso.svg",
    imageAlt: "Ilustrasi semangkuk Sop Bakso Sosis hangat dengan wortel",
    href: ROUTES.recipes,
  },
];

export const FOOTER_TAGLINE = "Masak hemat, belanja cermat.";

export const FOOTER_COLUMNS: readonly FooterColumn[] = [
  {
    heading: "Navigasi",
    links: [
      { label: "Home", href: ROUTES.home },
      { label: "Ingredient Prices", href: ROUTES.prices },
      { label: "Recipes", href: ROUTES.recipes },
    ],
  },
  {
    heading: "Bantuan",
    links: [
      { label: "Masuk Akun", href: ROUTES.login },
      { label: "Daftar Akun", href: ROUTES.register },
      { label: "Syarat & Ketentuan", href: ROUTES.terms },
    ],
  },
];

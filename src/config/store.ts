export const STORE_BRAND = {
  name: "KASET PITA 666",
  subtitle: "CASSETTE STORE",
  taglineId: "Toko Kaset Pita Bekas, Vintage & Kolektibel — Indonesia & Internasional.",
  taglineEn: "Secondhand, Vintage & Collectible Audio Cassette Store — Indonesia & Worldwide.",
  logoPath: "/images/brand/kaset-pita-666-logo.jpg",
  defaultCurrency: "IDR" as const,
  reservationTimeoutMinutes: 15,
  colors: {
    primary: "#A71920",
    background: "#F5F0E7",
    text: "#202020",
    secondary: "#D8C8B5",
    accent: "#B51F27",
    footer: "#202020",
  },
} as const;

export const INITIAL_GENRES = [
  { slug: "rock", label: "Rock", image: "/images/cassettes/roxx-self-titled.jpg" },
  { slug: "metal", label: "Metal", image: "/images/cassettes/black-sabbath-the-eternal-idol.jpg" },
  { slug: "alternative", label: "Alternative", image: "/images/cassettes/nirvana-in-utero.jpg" },
  { slug: "indie", label: "Indie", image: "/images/cassettes/sheila-on-7-berlayar.jpg" },
  { slug: "hip-hop", label: "Hip-Hop", image: "/images/cassettes/d12-devils-night.jpg" },
  { slug: "pop", label: "Pop", image: "/images/cassettes/carpenters-a-song-for-you.jpg" },
  { slug: "jazz", label: "Jazz", image: null },
  { slug: "electronic", label: "Electronic", image: null },
  { slug: "classical", label: "Classical", image: null },
  { slug: "soundtrack", label: "Soundtrack", image: null },
  { slug: "rnb", label: "R&B", image: null },
] as const;

export const PRODUCT_CATEGORIES = [
  "Vintage Cassette",
  "Secondhand Cassette",
  "Rare Cassette",
  "Limited Edition",
  "Japanese Cassette",
  "Indonesian Cassette",
  "International Collection",
  "Special Collection",
] as const;

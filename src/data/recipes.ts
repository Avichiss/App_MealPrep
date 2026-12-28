import AsyncStorage from "@react-native-async-storage/async-storage";

export interface Recipe {
  id: string;
  name: string;
  time: number;
  category?: string;
  description?: string;
  image?: string;
  servings?: number;
  ingredients?: string[];
  steps?: string[];
  instructions?: string;
  prepTip?: string;
}

const defaultRecipes: Recipe[] = [
  {
    id: "1",
    name: "Overnight Oats Pisang",
    time: 10,
    category: "Sarapan",
    description:
      "Sarapan praktis yang disiapkan malam sebelumnya, dengan pisang, yogurt, dan chia seed.",
    servings: 2,
    ingredients: [
      "100 g rolled oats",
      "200 ml susu rendah lemak atau susu kedelai",
      "100 g yogurt tawar",
      "1 sdm chia seed",
      "1 buah pisang matang",
      "1 sdt madu, opsional",
    ],
    steps: [
      "Campurkan oats, susu, yogurt, chia seed, dan madu di dalam wadah tertutup.",
      "Aduk sampai rata, lalu simpan di kulkas minimal 6 jam atau semalaman.",
      "Bagi ke dua mangkuk dan tambahkan irisan pisang sesaat sebelum disajikan.",
    ],
    prepTip:
      "Simpan oats tanpa topping di kulkas hingga 3 hari. Tambahkan pisang saat akan dimakan agar tidak cepat berubah warna.",
  },
  {
    id: "2",
    name: "Ayam Teriyaki dan Nasi Merah",
    time: 30,
    category: "Makan siang",
    description:
      "Ayam gurih-manis dengan brokoli dan nasi merah untuk bekal seimbang.",
    servings: 2,
    ingredients: [
      "250 g dada ayam tanpa kulit, potong dadu",
      "150 g beras merah",
      "150 g brokoli, potong kecil",
      "1 siung bawang putih, cincang",
      "2 sdm kecap asin rendah natrium",
      "1 sdm madu",
      "1 sdt minyak",
      "2 sdm air",
    ],
    steps: [
      "Masak beras merah sesuai petunjuk kemasan hingga empuk.",
      "Campur kecap asin, madu, dan air untuk membuat saus.",
      "Panaskan minyak, tumis bawang putih sebentar, lalu masukkan ayam.",
      "Masak ayam sampai matang merata, tuang saus, dan aduk hingga mengental.",
      "Kukus brokoli 3–4 menit. Sajikan bersama ayam dan nasi merah.",
    ],
    prepTip:
      "Bagi nasi, ayam, dan brokoli ke dua wadah. Dinginkan sebelum ditutup dan simpan di kulkas maksimal 3 hari.",
  },
  {
    id: "3",
    name: "Nasi Goreng Sayur Telur",
    time: 20,
    category: "Makan malam",
    description:
      "Menu rumahan cepat dengan nasi dingin, telur, wortel, dan kacang polong.",
    servings: 2,
    ingredients: [
      "300 g nasi putih dingin",
      "2 butir telur",
      "1 buah wortel kecil, potong dadu",
      "50 g kacang polong",
      "2 batang daun bawang, iris",
      "1 siung bawang putih, cincang",
      "1 sdm kecap manis",
      "1 sdt minyak",
      "Merica secukupnya",
    ],
    steps: [
      "Panaskan minyak di wajan, tumis bawang putih dan wortel selama 2 menit.",
      "Sisihkan sayur ke tepi wajan. Orak-arik telur sampai matang.",
      "Masukkan nasi, kacang polong, kecap manis, dan merica.",
      "Aduk dengan api sedang sampai nasi panas merata, lalu tambahkan daun bawang.",
    ],
    prepTip:
      "Gunakan nasi yang sudah didinginkan di kulkas dan panaskan sampai benar-benar panas sebelum disantap.",
  },
  {
    id: "4",
    name: "Tumis Tempe Buncis",
    time: 25,
    category: "Menu nabati",
    description:
      "Tempe dan buncis ditumis dengan bawang serta sedikit kecap untuk lauk tinggi protein.",
    servings: 2,
    ingredients: [
      "200 g tempe, potong tipis",
      "150 g buncis, potong serong",
      "2 siung bawang putih, iris",
      "3 butir bawang merah, iris",
      "1 sdm kecap manis",
      "100 ml air",
      "1 sdt minyak",
      "Cabai merah iris, opsional",
    ],
    steps: [
      "Panaskan minyak dan tumis bawang merah serta bawang putih sampai harum.",
      "Masukkan tempe dan masak 3–4 menit hingga permukaannya keemasan.",
      "Tambahkan buncis, kecap manis, dan air. Aduk rata.",
      "Tutup wajan dan masak 5–7 menit sampai buncis empuk tetapi masih renyah.",
      "Cicipi, sesuaikan rasa, lalu sajikan dengan nasi hangat.",
    ],
    prepTip:
      "Simpan terpisah dari nasi agar tekstur buncis tetap baik. Habiskan dalam 3 hari setelah disimpan dingin.",
  },
  {
    id: "5",
    name: "Salad Ayam Alpukat",
    time: 25,
    category: "Makan siang",
    description:
      "Salad segar dengan ayam panggang, alpukat, tomat, dan saus lemon sederhana.",
    servings: 2,
    ingredients: [
      "200 g dada ayam",
      "100 g selada, sobek",
      "1 buah alpukat matang",
      "8 buah tomat ceri, belah dua",
      "1 sdm air perasan lemon",
      "1 sdm minyak zaitun",
      "1/4 sdt lada hitam",
      "Sejumput garam",
    ],
    steps: [
      "Bumbui ayam dengan lada dan sedikit garam, lalu panggang di wajan sampai matang.",
      "Diamkan ayam 5 menit sebelum diiris agar tetap juicy.",
      "Campurkan air lemon dan minyak zaitun untuk saus.",
      "Susun selada dan tomat di mangkuk, tambahkan ayam serta alpukat.",
      "Siram saus tepat sebelum disajikan.",
    ],
    prepTip:
      "Untuk bekal, simpan saus dan alpukat terpisah. Potong alpukat sesaat sebelum makan agar tidak cepat kecokelatan.",
  },
  {
    id: "6",
    name: "Sup Ayam Jagung",
    time: 35,
    category: "Makan malam",
    description:
      "Sup hangat berisi ayam, jagung, wortel, dan kuah bening yang ringan.",
    servings: 3,
    ingredients: [
      "250 g paha ayam tanpa tulang, potong kecil",
      "1 buah jagung manis, pipil",
      "1 buah wortel, iris",
      "1,2 liter air",
      "2 siung bawang putih, memarkan",
      "1 batang daun bawang, iris",
      "1/2 sdt garam",
      "1/4 sdt merica",
    ],
    steps: [
      "Didihkan air bersama bawang putih, lalu masukkan ayam.",
      "Kecilkan api dan buang buih yang muncul di permukaan.",
      "Masukkan wortel dan jagung, masak 15–20 menit sampai ayam matang dan sayur empuk.",
      "Bumbui dengan garam serta merica, lalu taburi daun bawang sebelum disajikan.",
    ],
    prepTip:
      "Dinginkan sup dengan cepat sebelum masuk kulkas. Hangatkan kembali sampai mendidih dan habiskan dalam 3 hari.",
  },
  {
    id: "7",
    name: "Wrap Tuna Sayur",
    time: 15,
    category: "Bekal praktis",
    description:
      "Tortilla isi tuna, jagung, dan sayuran renyah yang mudah dibawa.",
    servings: 2,
    ingredients: [
      "2 lembar tortilla gandum",
      "1 kaleng tuna dalam air, tiriskan",
      "2 sdm yogurt tawar",
      "50 g jagung pipil matang",
      "1/2 buah timun, iris tipis",
      "1 buah wortel kecil, parut",
      "2 lembar selada",
      "1 sdt air lemon",
    ],
    steps: [
      "Aduk tuna dengan yogurt dan air lemon sampai tercampur.",
      "Hangatkan tortilla sebentar agar lentur.",
      "Letakkan selada, wortel, timun, jagung, dan campuran tuna di tengah tortilla.",
      "Lipat sisi tortilla ke dalam, gulung rapat, lalu potong menjadi dua.",
    ],
    prepTip:
      "Keringkan sayuran sebelum dirakit dan bungkus rapat. Untuk persiapan lebih awal, simpan isian dan tortilla secara terpisah.",
  },
  {
    id: "8",
    name: "Pasta Tomat dan Bayam",
    time: 25,
    category: "Makan malam",
    description:
      "Pasta saus tomat sederhana dengan bayam dan taburan keju untuk makan malam cepat.",
    servings: 2,
    ingredients: [
      "160 g pasta gandum",
      "200 g tomat cincang",
      "80 g daun bayam",
      "2 siung bawang putih, cincang",
      "1 sdm minyak zaitun",
      "2 sdm keju parut",
      "1/2 sdt oregano kering",
      "Garam dan lada secukupnya",
    ],
    steps: [
      "Rebus pasta dalam air mendidih sesuai waktu pada kemasan, lalu tiriskan.",
      "Panaskan minyak dan tumis bawang putih sampai harum.",
      "Masukkan tomat dan oregano. Masak 8–10 menit sampai menjadi saus.",
      "Tambahkan bayam dan aduk sampai layu, lalu bumbui dengan garam serta lada.",
      "Masukkan pasta, aduk rata, dan sajikan dengan keju parut.",
    ],
    prepTip:
      "Simpan pasta dan saus dalam wadah tertutup di kulkas maksimal 3 hari. Percikkan sedikit air saat memanaskan kembali.",
  },
];

const STORAGE_KEY = "mealprep:recipes";
const defaultIds = new Set(defaultRecipes.map((recipe) => recipe.id));

let recipes: Recipe[] = [...defaultRecipes];

const isUserRecipe = (recipe: Recipe) => !defaultIds.has(recipe.id);

// Baca resep buatan user dari HP, sekali saat app dibuka.
// window tidak ada saat web dirender di server, jadi dilewati.
const ready: Promise<void> =
  typeof window === "undefined"
    ? Promise.resolve()
    : AsyncStorage.getItem(STORAGE_KEY)
        .then((raw) => {
          if (!raw) return;
          const saved = JSON.parse(raw) as Recipe[];
          recipes = [
            ...recipes.filter(isUserRecipe),
            ...saved,
            ...defaultRecipes,
          ];
        })
        .catch((error) => console.warn("Gagal membaca resep:", error));

function saveRecipes(): void {
  ready
    .then(() =>
      AsyncStorage.setItem(
        STORAGE_KEY,
        JSON.stringify(recipes.filter(isUserRecipe)),
      ),
    )
    .catch((error) => console.warn("Gagal menyimpan resep:", error));
}

// Hanya resep buatan user yang boleh dihapus, bukan resep bawaan.
export function canDeleteRecipe(id: string): boolean {
  return recipes.some((recipe) => recipe.id === id && isUserRecipe(recipe));
}

export function deleteRecipe(id: string): void {
  if (!canDeleteRecipe(id)) return;
  recipes = recipes.filter((recipe) => recipe.id !== id);
  saveRecipes();
}

export function loadRecipes(): Promise<Recipe[]> {
  return ready.then(getRecipes);
}

export function getRecipes(): Recipe[] {
  return [...recipes];
}

export function addRecipe(
  name: string,
  details: Omit<Partial<Recipe>, "id" | "name"> = {},
): Recipe {
  const newRecipe: Recipe = {
    ...details,
    id: Date.now().toString(),
    name,
    time: details.time ?? 15,
  };

  recipes = [newRecipe, ...recipes];
  saveRecipes();
  return newRecipe;
}

export function getRecipeById(id: string): Recipe | undefined {
  return recipes.find((recipe) => recipe.id === id);
}
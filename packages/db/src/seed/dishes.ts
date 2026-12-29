import type { DietType, MealSlot, NutritionSource } from '../generated/prisma/enums';
import { ingredients } from './ingredients';
import { recipes } from './recipes';

// Nutrition is calculated from recipes.ts and ingredients.ts. Diets and allergens are written here
// by hand, because a dish can carry more than its recipe shows; seed.test.ts checks that they are
// never looser than the ingredients.
//
// name | aliases | serving | cooked grams | diet | slots | allergens | cuisine
// diet:      G vegan, V vegetarian with dairy, E contains egg, N contains meat or fish;
//            J added when suitable for Jains
// slots:     B breakfast, L lunch, S snack, D dinner
// allergens: M milk, G gluten, N tree nuts and coconut, P peanut, S soy, E egg, F fish,
//            H shellfish, Z sesame
const ROWS = `
Poha|kanda poha,flattened rice|1 plate|200|G|BS|P|Maharashtrian
Vegetable upma|rava upma,upma|1 bowl|200|G|BS|GN|South Indian
Plain idli|idli,idly|3 pieces|150|GJ|BD|-|South Indian
Idli sambar|idli with sambar|3 idli + 1 bowl|350|G|BD|-|South Indian
Rava idli|sooji idli|3 pieces|180|V|B|MGN|South Indian
Plain dosa|sada dosa|1 large|110|GJ|BD|-|South Indian
Masala dosa|aloo dosa|1 large|200|G|BD|-|South Indian
Rava dosa|sooji dosa|1 large|130|G|BD|G|South Indian
Ragi dosa|finger millet dosa|2 pieces|150|GJ|BD|-|South Indian
Pesarattu|moong dosa,green gram dosa|2 pieces|180|G|BD|-|Andhra
Adai|mixed dal dosa|2 pieces|180|G|BD|-|Tamil
Onion uttapam|uttapam,uthappam|1 large|180|G|BD|-|South Indian
Medu vada|vada,uddina vada|2 pieces|100|G|BS|-|South Indian
Ven pongal|khara pongal|1 bowl|220|VJ|B|MN|Tamil
Appam|palappam|2 pieces|140|GJ|BD|N|Kerala
Puttu with kadala curry|puttu kadala|1 plate|300|G|B|N|Kerala
Idiyappam|string hoppers,nool puttu|3 pieces|150|GJ|BD|-|Kerala
Besan chilla|besan cheela,gram flour pancake|2 pieces|160|G|BSD|-|North Indian
Moong dal chilla|moong cheela|2 pieces|170|G|BSD|-|North Indian
Paneer stuffed moong chilla|paneer chilla|2 pieces|220|V|BD|M|North Indian
Oats chilla|oats cheela|2 pieces|160|G|BS|G|North Indian
Aloo paratha|potato paratha|1 large|150|V|BL|MG|Punjabi
Gobi paratha|cauliflower paratha|1 large|150|V|BL|MG|Punjabi
Paneer paratha|cottage cheese paratha|1 large|150|VJ|BLD|MG|Punjabi
Methi thepla|thepla|3 pieces|105|VJ|BS|MG|Gujarati
Plain paratha|tawa paratha|1 piece|70|GJ|BLD|G|North Indian
Dal paratha|leftover dal paratha|1 large|140|G|BL|G|North Indian
Sabudana khichdi|sago khichdi|1 bowl|200|G|BS|P|Maharashtrian
Vermicelli upma|semiya upma,sevai|1 bowl|200|G|BS|G|South Indian
Daliya upma|broken wheat upma|1 bowl|220|G|BD|G|North Indian
Sweet daliya porridge|meetha daliya|1 bowl|250|VJ|B|MG|North Indian
Ragi malt with milk|ragi java,ragi ambali|1 glass|250|VJ|BS|M|Karnataka
Oats porridge with milk|oatmeal,oats|1 bowl|250|VJ|B|MG|Continental
Masala oats|savoury oats|1 bowl|250|G|BSD|G|Indian
Overnight oats with curd|curd oats|1 bowl|250|VJ|B|MG|Continental
Muesli with milk|muesli|1 bowl|240|VJ|B|MGN|Continental
Cornflakes with milk|corn flakes|1 bowl|230|VJ|B|MG|Continental
Vegetable sandwich|veg sandwich|1 sandwich|150|V|BS|MG|Indian
Paneer sandwich|grilled paneer sandwich|1 sandwich|180|V|BSD|MG|Indian
Peanut butter toast|pb toast|2 slices|90|GJ|BS|GP|Continental
Khaman dhokla|dhokla|4 pieces|160|GJ|BS|-|Gujarati
Handvo|savoury lentil cake|2 pieces|160|V|BS|MZ|Gujarati
Khandvi|besan rolls|6 pieces|120|VJ|S|MZN|Gujarati
Misal pav|misal|1 plate|300|G|BL|GP|Maharashtrian
Thalipeeth|multigrain pancake|1 large|120|G|BS|G|Maharashtrian
Kothimbir vadi|coriander fritters|4 pieces|120|G|S|Z|Maharashtrian
Chole bhature|chana bhatura|1 plate|350|V|BL|MG|Punjabi
Puri bhaji|poori aloo|3 puri + bhaji|250|G|BL|G|North Indian
Boiled eggs|egg,anda,boiled egg|2 eggs|100|E|BSD|E|Indian
Egg white omelette|egg whites|4 whites|150|E|BSD|E|Indian
Masala omelette|omelette,omelet|2 eggs|130|E|BSD|E|Indian
Egg bhurji|anda bhurji,scrambled eggs|2 eggs|150|E|BLD|E|Indian
Omelette with toast|bread omelette|2 eggs + 2 slices|190|E|BD|EG|Indian
Egg sandwich|boiled egg sandwich|1 sandwich|160|E|BS|EGM|Continental
Egg dosa|mutta dosa|1 large|160|E|BD|E|South Indian
Egg paratha|anda paratha|1 large|150|E|BD|EG|North Indian
Phulka|roti,chapati,chapatti|1 piece|35|GJ|LD|G|North Indian
Jowar roti|jowar bhakri|1 piece|60|GJ|LD|-|Maharashtrian
Bajra roti|bajra bhakri|1 piece|60|GJ|LD|-|Rajasthani
Makki roti|corn roti|1 piece|70|GJ|LD|-|Punjabi
Ragi roti|finger millet roti|1 piece|60|GJ|BLD|-|Karnataka
Missi roti|besan roti|1 piece|60|G|LD|G|Rajasthani
Tandoori roti|tandoori chapati|1 piece|60|GJ|LD|G|Punjabi
Steamed rice|chawal,white rice,plain rice|1 bowl|150|GJ|LD|-|Indian
Brown rice|cooked brown rice|1 bowl|150|GJ|LD|-|Indian
Jeera rice|cumin rice|1 bowl|160|VJ|LD|M|North Indian
Lemon rice|chitranna|1 bowl|180|GJ|LD|P|South Indian
Tamarind rice|puliyogare,pulihora|1 bowl|180|GJ|LD|P|South Indian
Coconut rice|thengai sadam|1 bowl|180|GJ|LD|N|South Indian
Curd rice|thayir sadam,dahi chawal|1 bowl|250|VJ|LD|M|South Indian
Vegetable pulao|veg pulav|1 bowl|200|G|LD|-|North Indian
Vegetable biryani|veg biryani|1 plate|300|V|LD|M|Hyderabadi
Quinoa pulao|quinoa upma|1 bowl|200|G|LD|-|Indian
Foxtail millet pulao|kangni pulao,thinai pulao|1 bowl|200|G|LD|-|South Indian
Moong dal khichdi|khichdi,khichri|1 bowl|280|VJ|LD|M|North Indian
Masala khichdi|vegetable khichdi|1 bowl|300|V|LD|M|Gujarati
Millet khichdi|bajra khichdi|1 bowl|280|VJ|LD|M|Rajasthani
Bisi bele bath|bisibele bhath|1 bowl|300|V|LD|MN|Karnataka
Sambar rice|sambar sadam|1 bowl|300|G|LD|-|Tamil
Rasam rice|rasam sadam|1 bowl|300|G|LD|-|Tamil
Dal chawal|dal rice|1 plate|300|G|LD|-|North Indian
Rajma chawal|rajma rice|1 plate|350|G|LD|-|Punjabi
Kadhi chawal|kadhi rice|1 plate|350|V|LD|M|Punjabi
Chole chawal|chana rice|1 plate|350|G|LD|-|Punjabi
Toor dal tadka|dal,arhar dal,yellow dal|1 katori|180|G|LD|-|North Indian
Moong dal|yellow moong dal|1 katori|180|GJ|LD|-|North Indian
Masoor dal|red lentil dal|1 katori|180|G|LD|-|North Indian
Chana dal|split chickpea dal|1 katori|180|G|LD|-|North Indian
Dal makhani|kaali dal|1 katori|200|V|LD|M|Punjabi
Panchmel dal|panchratna dal|1 katori|180|VJ|LD|M|Rajasthani
Dal palak|spinach dal|1 katori|200|G|LD|-|North Indian
Gujarati dal|sweet sour dal|1 katori|200|GJ|LD|P|Gujarati
Sambar|sambhar|1 bowl|200|G|BLD|-|South Indian
Rasam|chaaru,saaru|1 bowl|200|G|LD|-|South Indian
Rajma masala|rajma,kidney beans curry|1 bowl|200|G|LD|-|Punjabi
Chole masala|chole,chana masala|1 bowl|200|G|LD|-|Punjabi
Kala chana curry|black chickpea curry|1 bowl|200|G|BLD|-|North Indian
Lobia curry|black eyed pea curry,chawli|1 bowl|200|G|LD|-|North Indian
Green moong curry|sabut moong,whole moong|1 bowl|200|G|LD|-|North Indian
Matki usal|moth bean usal,sprouts usal|1 bowl|200|G|BLD|N|Maharashtrian
Punjabi kadhi pakora|kadhi pakoda|1 bowl|220|V|LD|M|Punjabi
Gujarati kadhi|sweet kadhi|1 bowl|200|VJ|LD|M|Gujarati
Paneer bhurji|scrambled paneer|1 bowl|150|V|BLD|M|North Indian
Low-fat paneer bhurji|skim paneer bhurji|1 bowl|150|V|BLD|M|North Indian
Palak paneer|spinach paneer|1 bowl|200|V|LD|M|Punjabi
Matar paneer|peas paneer|1 bowl|200|V|LD|M|Punjabi
Paneer butter masala|paneer makhani|1 bowl|200|V|LD|MN|Punjabi
Kadai paneer|karahi paneer|1 bowl|200|V|LD|M|Punjabi
Paneer tikka|grilled paneer|6 pieces|180|V|SD|M|Punjabi
Jain paneer sabzi|paneer tomato sabzi|1 bowl|180|VJ|LD|M|Jain
Soya chunk curry|soya chunks,nutri curry,meal maker curry|1 bowl|200|G|LD|S|North Indian
Soya keema matar|soya mince|1 bowl|200|G|LD|S|North Indian
Tofu bhurji|scrambled tofu|1 bowl|180|G|BLD|S|Indian
Palak tofu|spinach tofu|1 bowl|200|G|LD|S|Indian
Tofu tikka|grilled tofu|6 pieces|180|G|SD|S|Indian
Aloo gobi|potato cauliflower|1 katori|150|G|LD|-|North Indian
Bhindi masala|okra sabzi,bhindi fry|1 katori|130|G|LD|-|North Indian
Jain bhindi sabzi|plain okra sabzi|1 katori|130|GJ|LD|-|Jain
Baingan bharta|roasted brinjal mash|1 katori|160|G|LD|-|Punjabi
Lauki sabzi|bottle gourd,dudhi sabzi|1 katori|160|GJ|LD|-|North Indian
Lauki chana dal|dudhi chana dal|1 bowl|200|G|LD|-|North Indian
Turai sabzi|ridge gourd sabzi|1 katori|150|GJ|LD|-|North Indian
Tinda masala|apple gourd sabzi|1 katori|150|G|LD|-|Punjabi
Karela sabzi|bitter gourd fry|1 katori|120|G|LD|-|North Indian
Cabbage sabzi|patta gobi,cabbage poriyal|1 katori|130|G|LD|-|South Indian
Beans poriyal|french beans sabzi|1 katori|130|GJ|LD|N|Tamil
Carrot beans thoran|carrot thoran|1 katori|130|G|LD|N|Kerala
Avial|aviyal|1 bowl|180|V|LD|MN|Kerala
Methi aloo|fenugreek potato|1 katori|140|G|LD|-|North Indian
Aloo matar|potato peas curry|1 bowl|200|G|LD|-|North Indian
Jeera aloo|cumin potato|1 katori|140|G|LD|-|North Indian
Mushroom matar|mushroom peas curry|1 bowl|200|G|LD|-|North Indian
Mixed vegetable sabzi|mix veg|1 katori|150|G|LD|-|North Indian
Vegetable kurma|veg korma|1 bowl|200|G|LD|N|South Indian
Sarson ka saag|mustard greens|1 bowl|200|V|LD|M|Punjabi
Gatte ki sabzi|besan dumpling curry|1 bowl|200|VJ|LD|M|Rajasthani
Sev tameta|sev tamatar|1 bowl|180|GJ|LD|-|Gujarati
Undhiyu|mixed winter vegetables|1 bowl|200|G|LD|PZN|Gujarati
Dal dhokli|wheat dumplings in dal|1 bowl|300|VJ|LD|MGP|Gujarati
Pav bhaji|pao bhaji|1 plate|300|V|SD|MG|Maharashtrian
Chicken curry|murgh curry,home chicken curry|1 bowl|200|N|LD|-|North Indian
Butter chicken|murgh makhani|1 bowl|220|N|LD|MN|Punjabi
Chicken tikka|grilled chicken tikka|6 pieces|180|N|SD|M|Punjabi
Tandoori chicken|tandoori murgh|2 pieces|200|N|LD|M|Punjabi
Grilled chicken breast|chicken breast|1 breast|150|N|LD|-|Continental
Chicken biryani|murgh biryani|1 plate|350|N|LD|M|Hyderabadi
Chicken pulao|chicken pulav|1 plate|300|N|LD|-|North Indian
Chicken keema|minced chicken,chicken mince|1 bowl|180|N|LD|-|North Indian
Chicken chettinad|chettinad kozhi|1 bowl|200|N|LD|N|Tamil
Chicken stew|kerala chicken stew|1 bowl|250|N|BLD|N|Kerala
Chicken sukka|kori sukka|1 bowl|170|N|LD|N|Mangalorean
Palak chicken|saag chicken|1 bowl|220|N|LD|-|Punjabi
Chicken salad|grilled chicken salad|1 bowl|250|N|LD|-|Continental
Chicken clear soup|chicken soup|1 bowl|250|N|SD|-|Indian
Chicken roll|chicken kathi roll|1 roll|200|N|LSD|G|Bengali
Chicken sandwich|grilled chicken sandwich|1 sandwich|180|N|BS|G|Continental
Mutton curry|goat curry|1 bowl|200|N|LD|-|North Indian
Rogan josh|mutton rogan josh|1 bowl|200|N|LD|M|Kashmiri
Mutton keema|goat mince,kheema|1 bowl|180|N|LD|-|North Indian
Mutton biryani|gosht biryani|1 plate|350|N|LD|M|Hyderabadi
Fish curry|machli curry|1 bowl|200|N|LD|F|Coastal
Bengali fish curry|macher jhol|1 bowl|220|N|LD|F|Bengali
Kerala fish curry|meen curry|1 bowl|200|N|LD|FN|Kerala
Grilled fish|tawa fish|1 fillet|150|N|LD|F|Coastal
Fish fry|rava fish fry|2 pieces|150|N|LD|FG|Coastal
Fish tikka|machli tikka|6 pieces|180|N|SD|FM|Punjabi
Prawn curry|jhinga curry|1 bowl|200|N|LD|HN|Coastal
Prawn masala|prawn roast|1 bowl|170|N|LD|H|Coastal
Egg curry|anda curry|2 eggs|220|E|LD|E|North Indian
Egg biryani|anda biryani|1 plate|320|E|LD|EM|Hyderabadi
Egg fried rice|anda fried rice|1 plate|280|E|LD|ESG|Indo-Chinese
Curd|dahi,yogurt,plain curd|1 bowl|150|VJ|BLSD|M|Indian
Greek yogurt|hung curd,high protein yogurt|1 bowl|150|VJ|BS|M|Continental
Cucumber raita|kheera raita|1 bowl|150|VJ|LD|M|North Indian
Boondi raita|boondi dahi|1 bowl|160|VJ|LD|M|North Indian
Buttermilk|chaas,mattha|1 glass|250|VJ|LS|M|Indian
Sweet lassi|lassi|1 glass|250|VJ|S|M|Punjabi
Milk|toned milk,doodh|1 glass|250|VJ|BSD|M|Indian
Masala chai|tea,chai|1 cup|150|V|BS|M|Indian
Whey protein shake|protein shake,whey|1 scoop in water|280|VJ|BS|M|Continental
Banana milkshake|banana shake|1 glass|300|VJ|BS|M|Indian
Roasted chana|bhuna chana|1 handful|40|GJ|S|-|Indian
Sprouts salad|moong sprouts,sprouts chaat|1 bowl|150|G|BSD|-|Indian
Boiled chana chaat|chickpea chaat|1 bowl|180|G|S|-|North Indian
Roasted makhana|foxnuts,phool makhana|1 bowl|30|GJ|S|-|Indian
Peanut chaat|boiled peanut chaat|1 small bowl|80|G|S|P|Indian
Mixed nuts|dry fruits,almonds|1 handful|30|GJ|BS|N|Indian
Peanut chikki|groundnut brittle|1 piece|30|GJ|S|P|Maharashtrian
Bhel puri|bhelpuri|1 plate|150|G|S|GP|Maharashtrian
Samosa|aloo samosa|1 piece|80|G|S|G|North Indian
Fruit bowl|mixed fruit,fruit salad|1 bowl|200|GJ|BS|-|Indian
Banana|kela|1 medium|120|GJ|BS|-|Indian
Kachumber salad|onion tomato salad|1 bowl|120|G|LD|-|North Indian
Vegetable soup|clear veg soup|1 bowl|250|G|SD|-|Indian
Tomato soup|tamatar soup|1 bowl|250|V|SD|M|Indian
Apple|seb|1 medium|180|GJ|BS|-|Indian
Papaya bowl|papita|1 bowl|200|GJ|BS|-|Indian
Coconut water|nariyal pani,tender coconut|1 glass|250|GJ|S|N|Indian
Vegetable hakka noodles|veg noodles,chow mein|1 plate|250|G|LD|GS|Indo-Chinese
Vegetable fried rice|veg fried rice|1 plate|250|G|LD|GS|Indo-Chinese
`;

export const ALLERGENS: Record<string, string> = {
  M: 'milk',
  G: 'gluten',
  N: 'tree nuts',
  P: 'peanut',
  S: 'soy',
  E: 'egg',
  F: 'fish',
  H: 'shellfish',
  Z: 'sesame',
};
const SLOTS: Record<string, MealSlot> = {
  B: 'BREAKFAST',
  L: 'LUNCH',
  S: 'SNACK',
  D: 'DINNER',
};
const DIETS: Record<string, DietType[]> = {
  G: ['VEGAN', 'VEG', 'EGG', 'NON_VEG'],
  V: ['VEG', 'EGG', 'NON_VEG'],
  E: ['EGG', 'NON_VEG'],
  N: ['NON_VEG'],
};

function lookup<T>(map: Record<string, T>, code: string, row: string): T {
  const value = map[code];
  if (value === undefined) throw new Error(`Unknown code "${code}" in dish row: ${row}`);
  return value;
}

const round1 = (n: number) => Math.round(n * 10) / 10;

type Row = [string, string, string, string, string, string, string, string];

/** Above this share of calories from packaged foods, the pack values decide the result. */
const LABEL_SHARE = 0.15;

/** Adds up the raw ingredients of one serving. Cooking changes the water, not these numbers. */
function nutrition(name: string) {
  const recipe = recipes.get(name);
  if (!recipe) throw new Error(`No recipe for ${name}`);
  const total = { kcal: 0, proteinG: 0, carbsG: 0, fatG: 0 };
  let labelKcal = 0;
  for (const { ingredient, grams } of recipe) {
    const food = ingredients.get(ingredient);
    if (!food || !(grams > 0)) throw new Error(`Bad ingredient "${ingredient}" in ${name}`);
    const share = grams / 100;
    total.kcal += food.kcal * share;
    total.proteinG += food.proteinG * share;
    total.carbsG += food.carbsG * share;
    total.fatG += food.fatG * share;
    if (food.source === 'LABEL') labelKcal += food.kcal * share;
  }
  const source: NutritionSource = labelKcal > total.kcal * LABEL_SHARE ? 'LABEL' : 'IFCT_2017';
  return { total, source };
}

function parse(row: string) {
  const cells = row.split('|');
  if (cells.length !== 8) throw new Error(`Expected 8 columns in dish row: ${row}`);
  const [name, aliases, label, g, diet, slots, allergens, cuisine] = cells as Row;
  const grams = Number(g);
  const { total, source } = nutrition(name);
  const per100g = (n: number) => round1((n * 100) / grams);
  return {
    name,
    aliases: aliases.split(','),
    kcalPer100g: per100g(total.kcal),
    proteinPer100g: per100g(total.proteinG),
    carbsPer100g: per100g(total.carbsG),
    fatPer100g: per100g(total.fatG),
    typicalServing: {
      label,
      grams,
      kcal: Math.round(total.kcal),
      proteinG: round1(total.proteinG),
      carbsG: round1(total.carbsG),
      fatG: round1(total.fatG),
    },
    nutritionSource: source,
    isIndian: cuisine !== 'Continental',
    dietTypes: [
      ...lookup(DIETS, diet.charAt(0), row),
      ...(diet.endsWith('J') ? (['JAIN'] as const) : []),
    ],
    mealSlots: [...slots].map((s) => lookup(SLOTS, s, row)),
    allergens: allergens === '-' ? [] : [...allergens].map((a) => lookup(ALLERGENS, a, row)),
    cuisine,
  };
}

export const dishes = ROWS.trim().split('\n').map(parse);

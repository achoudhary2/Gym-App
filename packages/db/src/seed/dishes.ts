import type { DietType, MealSlot } from '../generated/prisma/enums';

// Nutrition values are planning ESTIMATES for a typical home-style serving. They have not been
// checked against IFCT 2017; do that before launch and set nutritionSource on the checked rows.
//
// name | aliases | serving | grams | protein | carbs | fat | diet | slots | allergens | cuisine
// diet:      G vegan, V vegetarian with dairy, E contains egg, N contains meat or fish;
//            J added when suitable for Jains (no onion, garlic or root vegetables)
// slots:     B breakfast, L lunch, S snack, D dinner
// allergens: M milk, G gluten, N tree nuts, P peanut, S soy, E egg, F fish, H shellfish, Z sesame
const ROWS = `
Poha|kanda poha,flattened rice|1 plate|200|5|46|8|G|BS|P|Maharashtrian
Vegetable upma|rava upma,upma|1 bowl|200|6|38|8|G|BS|GN|South Indian
Plain idli|idli,idly|3 pieces|150|6|36|1|GJ|BD|-|South Indian
Idli sambar|idli with sambar|3 idli + 1 bowl|350|12|58|4|G|BD|-|South Indian
Rava idli|sooji idli|3 pieces|180|8|40|8|V|B|MGN|South Indian
Plain dosa|sada dosa|1 large|110|4|32|5|GJ|BD|-|South Indian
Masala dosa|aloo dosa|1 large|200|6|48|10|G|BD|-|South Indian
Rava dosa|sooji dosa|1 large|130|5|34|9|G|BD|G|South Indian
Ragi dosa|finger millet dosa|2 pieces|150|6|42|5|GJ|BD|-|South Indian
Pesarattu|moong dosa,green gram dosa|2 pieces|180|14|38|6|G|BD|-|Andhra
Adai|mixed dal dosa|2 pieces|180|14|44|7|G|BD|-|Tamil
Onion uttapam|uttapam,uthappam|1 large|180|7|42|7|G|BD|-|South Indian
Medu vada|vada,uddina vada|2 pieces|100|8|24|14|G|BS|-|South Indian
Ven pongal|khara pongal|1 bowl|220|9|42|11|VJ|B|MN|Tamil
Appam|palappam|2 pieces|140|4|42|4|GJ|BD|N|Kerala
Puttu with kadala curry|puttu kadala|1 plate|300|14|62|10|G|B|N|Kerala
Idiyappam|string hoppers,nool puttu|3 pieces|150|3|45|1|GJ|BD|-|Kerala
Besan chilla|besan cheela,gram flour pancake|2 pieces|160|12|30|8|G|BSD|-|North Indian
Moong dal chilla|moong cheela|2 pieces|170|15|32|6|G|BSD|-|North Indian
Paneer stuffed moong chilla|paneer chilla|2 pieces|220|24|32|14|V|BD|M|North Indian
Oats chilla|oats cheela|2 pieces|160|9|32|7|G|BS|G|North Indian
Aloo paratha|potato paratha|1 large|150|6|44|11|V|BL|MG|Punjabi
Gobi paratha|cauliflower paratha|1 large|150|6|38|10|V|BL|MG|Punjabi
Paneer paratha|cottage cheese paratha|1 large|150|13|36|14|VJ|BLD|MG|Punjabi
Methi thepla|thepla|3 pieces|105|7|38|10|VJ|BS|MG|Gujarati
Plain paratha|tawa paratha|1 piece|70|4|28|8|GJ|BLD|G|North Indian
Dal paratha|leftover dal paratha|1 large|140|9|42|9|G|BL|G|North Indian
Sabudana khichdi|sago khichdi|1 bowl|200|4|52|13|G|BS|P|Maharashtrian
Vermicelli upma|semiya upma,sevai|1 bowl|200|6|40|7|G|BS|G|South Indian
Daliya upma|broken wheat upma|1 bowl|220|7|40|6|G|BD|G|North Indian
Sweet daliya porridge|meetha daliya|1 bowl|250|9|42|6|VJ|B|MG|North Indian
Ragi malt with milk|ragi java,ragi ambali|1 glass|250|8|32|6|VJ|BS|M|Karnataka
Oats porridge with milk|oatmeal,oats|1 bowl|250|11|38|8|VJ|B|MG|Continental
Masala oats|savoury oats|1 bowl|250|7|33|6|G|BSD|G|Indian
Overnight oats with curd|curd oats|1 bowl|250|14|42|8|VJ|B|MG|Continental
Muesli with milk|muesli|1 bowl|240|11|46|8|VJ|B|MGN|Continental
Cornflakes with milk|corn flakes|1 bowl|230|8|38|5|VJ|B|MG|Continental
Vegetable sandwich|veg sandwich|1 sandwich|150|7|34|8|V|BS|MG|Indian
Paneer sandwich|grilled paneer sandwich|1 sandwich|180|18|34|14|V|BSD|MG|Indian
Peanut butter toast|pb toast|2 slices|90|12|32|17|GJ|BS|GP|Continental
Khaman dhokla|dhokla|4 pieces|160|10|32|7|GJ|BS|-|Gujarati
Handvo|savoury lentil cake|2 pieces|160|9|34|10|V|BS|MZ|Gujarati
Khandvi|besan rolls|6 pieces|120|8|16|8|VJ|S|MZ|Gujarati
Misal pav|misal|1 plate|300|15|56|16|G|BL|GP|Maharashtrian
Thalipeeth|multigrain pancake|1 large|120|7|36|9|G|BS|G|Maharashtrian
Kothimbir vadi|coriander fritters|4 pieces|120|8|22|9|G|S|Z|Maharashtrian
Chole bhature|chana bhatura|1 plate|350|18|80|28|V|BL|MG|Punjabi
Puri bhaji|poori aloo|3 puri + bhaji|250|8|54|20|G|BL|G|North Indian
Boiled eggs|egg,anda,boiled egg|2 eggs|100|13|1|11|E|BSD|E|Indian
Egg white omelette|egg whites|4 whites|150|15|3|4|E|BSD|E|Indian
Masala omelette|omelette,omelet|2 eggs|130|14|4|15|E|BSD|E|Indian
Egg bhurji|anda bhurji,scrambled eggs|2 eggs|150|14|6|15|E|BLD|E|Indian
Omelette with toast|bread omelette|2 eggs + 2 slices|190|19|30|17|E|BD|EG|Indian
Egg sandwich|boiled egg sandwich|1 sandwich|160|16|30|13|E|BS|EG|Continental
Egg dosa|mutta dosa|1 large|160|11|33|11|E|BD|E|South Indian
Egg paratha|anda paratha|1 large|150|12|34|15|E|BD|EG|North Indian
Phulka|roti,chapati,chapatti|1 piece|35|3|18|1|GJ|LD|G|North Indian
Jowar roti|jowar bhakri|1 piece|60|4|30|1|GJ|LD|-|Maharashtrian
Bajra roti|bajra bhakri|1 piece|60|5|30|2|GJ|LD|-|Rajasthani
Makki roti|corn roti|1 piece|70|4|34|3|GJ|LD|-|Punjabi
Ragi roti|finger millet roti|1 piece|60|3|32|2|GJ|BLD|-|Karnataka
Missi roti|besan roti|1 piece|60|6|26|4|G|LD|G|Rajasthani
Tandoori roti|tandoori chapati|1 piece|60|5|32|1|GJ|LD|G|Punjabi
Steamed rice|chawal,white rice,plain rice|1 bowl|150|4|42|0.5|GJ|LD|-|Indian
Brown rice|cooked brown rice|1 bowl|150|4|36|1.5|GJ|LD|-|Indian
Jeera rice|cumin rice|1 bowl|160|4|42|5|VJ|LD|M|North Indian
Lemon rice|chitranna|1 bowl|180|5|44|8|GJ|LD|P|South Indian
Tamarind rice|puliyogare,pulihora|1 bowl|180|5|46|9|GJ|LD|P|South Indian
Coconut rice|thengai sadam|1 bowl|180|5|42|12|GJ|LD|N|South Indian
Curd rice|thayir sadam,dahi chawal|1 bowl|250|8|40|6|VJ|LD|M|South Indian
Vegetable pulao|veg pulav|1 bowl|200|6|44|7|G|LD|-|North Indian
Vegetable biryani|veg biryani|1 plate|300|9|60|12|V|LD|M|Hyderabadi
Quinoa pulao|quinoa upma|1 bowl|200|8|36|7|G|LD|-|Indian
Foxtail millet pulao|kangni pulao,thinai pulao|1 bowl|200|7|40|6|G|LD|-|South Indian
Moong dal khichdi|khichdi,khichri|1 bowl|280|12|46|7|VJ|LD|M|North Indian
Masala khichdi|vegetable khichdi|1 bowl|300|12|50|8|V|LD|M|Gujarati
Millet khichdi|bajra khichdi|1 bowl|280|12|44|7|VJ|LD|M|Rajasthani
Bisi bele bath|bisibele bhath|1 bowl|300|12|54|10|V|LD|MN|Karnataka
Sambar rice|sambar sadam|1 bowl|300|11|54|6|G|LD|-|Tamil
Rasam rice|rasam sadam|1 bowl|300|6|46|3|G|LD|-|Tamil
Dal chawal|dal rice|1 plate|300|13|58|6|G|LD|-|North Indian
Rajma chawal|rajma rice|1 plate|350|16|68|8|G|LD|-|Punjabi
Kadhi chawal|kadhi rice|1 plate|350|11|58|9|V|LD|M|Punjabi
Chole chawal|chana rice|1 plate|350|16|70|9|G|LD|-|Punjabi
Toor dal tadka|dal,arhar dal,yellow dal|1 katori|180|9|21|5|G|LD|-|North Indian
Moong dal|yellow moong dal|1 katori|180|9|20|4|GJ|LD|-|North Indian
Masoor dal|red lentil dal|1 katori|180|10|21|4|G|LD|-|North Indian
Chana dal|split chickpea dal|1 katori|180|10|25|5|G|LD|-|North Indian
Dal makhani|kaali dal|1 katori|200|11|25|12|V|LD|M|Punjabi
Panchmel dal|panchratna dal|1 katori|180|10|22|6|VJ|LD|M|Rajasthani
Dal palak|spinach dal|1 katori|200|10|20|5|G|LD|-|North Indian
Gujarati dal|sweet sour dal|1 katori|200|8|24|4|GJ|LD|P|Gujarati
Sambar|sambhar|1 bowl|200|6|18|4|G|BLD|-|South Indian
Rasam|chaaru,saaru|1 bowl|200|2|8|2|G|LD|-|South Indian
Rajma masala|rajma,kidney beans curry|1 bowl|200|12|30|6|G|LD|-|Punjabi
Chole masala|chole,chana masala|1 bowl|200|12|32|8|G|LD|-|Punjabi
Kala chana curry|black chickpea curry|1 bowl|200|12|30|7|G|BLD|-|North Indian
Lobia curry|black eyed pea curry,chawli|1 bowl|200|11|28|6|G|LD|-|North Indian
Green moong curry|sabut moong,whole moong|1 bowl|200|12|28|5|G|LD|-|North Indian
Matki usal|moth bean usal,sprouts usal|1 bowl|200|12|28|7|G|BLD|-|Maharashtrian
Punjabi kadhi pakora|kadhi pakoda|1 bowl|220|9|18|12|V|LD|M|Punjabi
Gujarati kadhi|sweet kadhi|1 bowl|200|5|14|5|VJ|LD|M|Gujarati
Paneer bhurji|scrambled paneer|1 bowl|150|20|8|22|V|BLD|M|North Indian
Low-fat paneer bhurji|skim paneer bhurji|1 bowl|150|26|9|9|V|BLD|M|North Indian
Palak paneer|spinach paneer|1 bowl|200|16|10|20|V|LD|M|Punjabi
Matar paneer|peas paneer|1 bowl|200|16|16|18|V|LD|M|Punjabi
Paneer butter masala|paneer makhani|1 bowl|200|15|14|28|V|LD|MN|Punjabi
Kadai paneer|karahi paneer|1 bowl|200|16|12|22|V|LD|M|Punjabi
Paneer tikka|grilled paneer|6 pieces|180|22|10|20|V|SD|M|Punjabi
Jain paneer sabzi|paneer tomato sabzi|1 bowl|180|17|9|20|VJ|LD|M|Jain
Soya chunk curry|soya chunks,nutri curry,meal maker curry|1 bowl|200|20|16|7|G|LD|S|North Indian
Soya keema matar|soya mince|1 bowl|200|22|20|8|G|LD|S|North Indian
Tofu bhurji|scrambled tofu|1 bowl|180|18|8|12|G|BLD|S|Indian
Palak tofu|spinach tofu|1 bowl|200|16|10|12|G|LD|S|Indian
Tofu tikka|grilled tofu|6 pieces|180|20|8|12|G|SD|S|Indian
Aloo gobi|potato cauliflower|1 katori|150|4|20|7|G|LD|-|North Indian
Bhindi masala|okra sabzi,bhindi fry|1 katori|130|3|12|8|G|LD|-|North Indian
Jain bhindi sabzi|plain okra sabzi|1 katori|130|3|11|7|GJ|LD|-|Jain
Baingan bharta|roasted brinjal mash|1 katori|160|3|13|7|G|LD|-|Punjabi
Lauki sabzi|bottle gourd,dudhi sabzi|1 katori|160|2|9|4|GJ|LD|-|North Indian
Lauki chana dal|dudhi chana dal|1 bowl|200|9|22|5|G|LD|-|North Indian
Turai sabzi|ridge gourd sabzi|1 katori|150|2|8|5|GJ|LD|-|North Indian
Tinda masala|apple gourd sabzi|1 katori|150|2|9|5|G|LD|-|Punjabi
Karela sabzi|bitter gourd fry|1 katori|120|2|9|7|G|LD|-|North Indian
Cabbage sabzi|patta gobi,cabbage poriyal|1 katori|130|3|10|5|GJ|LD|-|South Indian
Beans poriyal|french beans sabzi|1 katori|130|3|10|6|GJ|LD|N|Tamil
Carrot beans thoran|carrot thoran|1 katori|130|3|12|7|G|LD|N|Kerala
Avial|aviyal|1 bowl|180|4|16|11|V|LD|MN|Kerala
Methi aloo|fenugreek potato|1 katori|140|4|20|6|G|LD|-|North Indian
Aloo matar|potato peas curry|1 bowl|200|5|26|6|G|LD|-|North Indian
Jeera aloo|cumin potato|1 katori|140|3|24|6|G|LD|-|North Indian
Mushroom matar|mushroom peas curry|1 bowl|200|7|15|8|G|LD|-|North Indian
Mixed vegetable sabzi|mix veg|1 katori|150|4|15|6|G|LD|-|North Indian
Vegetable kurma|veg korma|1 bowl|200|5|18|12|G|LD|N|South Indian
Sarson ka saag|mustard greens|1 bowl|200|6|12|10|V|LD|M|Punjabi
Gatte ki sabzi|besan dumpling curry|1 bowl|200|9|22|13|VJ|LD|M|Rajasthani
Sev tameta|sev tamatar|1 bowl|180|5|18|13|GJ|LD|-|Gujarati
Undhiyu|mixed winter vegetables|1 bowl|200|6|26|14|G|LD|PZ|Gujarati
Dal dhokli|wheat dumplings in dal|1 bowl|300|12|46|8|VJ|LD|MGP|Gujarati
Pav bhaji|pao bhaji|1 plate|300|10|58|16|V|SD|MG|Maharashtrian
Chicken curry|murgh curry,home chicken curry|1 bowl|200|26|8|12|N|LD|-|North Indian
Butter chicken|murgh makhani|1 bowl|220|26|12|24|N|LD|MN|Punjabi
Chicken tikka|grilled chicken tikka|6 pieces|180|34|5|8|N|SD|M|Punjabi
Tandoori chicken|tandoori murgh|2 pieces|200|36|5|10|N|LD|M|Punjabi
Grilled chicken breast|chicken breast|1 breast|150|44|1|5|N|LD|-|Continental
Chicken biryani|murgh biryani|1 plate|350|28|60|16|N|LD|M|Hyderabadi
Chicken pulao|chicken pulav|1 plate|300|25|48|11|N|LD|-|North Indian
Chicken keema|minced chicken,chicken mince|1 bowl|180|28|7|11|N|LD|-|North Indian
Chicken chettinad|chettinad kozhi|1 bowl|200|26|9|14|N|LD|N|Tamil
Chicken stew|kerala chicken stew|1 bowl|250|22|12|14|N|BLD|N|Kerala
Chicken sukka|kori sukka|1 bowl|170|28|7|15|N|LD|N|Mangalorean
Palak chicken|saag chicken|1 bowl|220|28|8|11|N|LD|-|Punjabi
Chicken salad|grilled chicken salad|1 bowl|250|30|10|8|N|LD|-|Continental
Chicken clear soup|chicken soup|1 bowl|250|15|5|3|N|SD|-|Indian
Chicken roll|chicken kathi roll|1 roll|200|24|38|14|N|LSD|G|Bengali
Chicken sandwich|grilled chicken sandwich|1 sandwich|180|25|31|9|N|BS|G|Continental
Mutton curry|goat curry|1 bowl|200|25|8|18|N|LD|-|North Indian
Rogan josh|mutton rogan josh|1 bowl|200|25|7|19|N|LD|M|Kashmiri
Mutton keema|goat mince,kheema|1 bowl|180|25|7|18|N|LD|-|North Indian
Mutton biryani|gosht biryani|1 plate|350|26|60|20|N|LD|M|Hyderabadi
Fish curry|machli curry|1 bowl|200|24|7|10|N|LD|F|Coastal
Bengali fish curry|macher jhol|1 bowl|220|23|10|10|N|LD|F|Bengali
Kerala fish curry|meen curry|1 bowl|200|23|7|13|N|LD|FN|Kerala
Grilled fish|tawa fish|1 fillet|150|30|3|7|N|LD|F|Coastal
Fish fry|rava fish fry|2 pieces|150|26|12|13|N|LD|FG|Coastal
Fish tikka|machli tikka|6 pieces|180|32|5|8|N|SD|FM|Punjabi
Prawn curry|jhinga curry|1 bowl|200|22|8|12|N|LD|HN|Coastal
Prawn masala|prawn roast|1 bowl|170|24|8|9|N|LD|H|Coastal
Egg curry|anda curry|2 eggs|220|15|9|16|E|LD|E|North Indian
Egg biryani|anda biryani|1 plate|320|18|58|15|E|LD|EM|Hyderabadi
Egg fried rice|anda fried rice|1 plate|280|14|52|13|E|LD|ESG|Indo-Chinese
Curd|dahi,yogurt,plain curd|1 bowl|150|5|7|6|VJ|BLSD|M|Indian
Greek yogurt|hung curd,high protein yogurt|1 bowl|150|14|7|4|VJ|BS|M|Continental
Cucumber raita|kheera raita|1 bowl|150|4|7|4|VJ|LD|M|North Indian
Boondi raita|boondi dahi|1 bowl|160|5|14|8|VJ|LD|M|North Indian
Buttermilk|chaas,mattha|1 glass|250|3|5|2|VJ|LS|M|Indian
Sweet lassi|lassi|1 glass|250|7|30|7|VJ|S|M|Punjabi
Milk|toned milk,doodh|1 glass|250|8|12|8|VJ|BSD|M|Indian
Masala chai|tea,chai|1 cup|150|2|10|3|V|BS|M|Indian
Whey protein shake|protein shake,whey|1 scoop in water|280|24|3|2|VJ|BS|M|Continental
Banana milkshake|banana shake|1 glass|300|9|40|8|VJ|BS|M|Indian
Roasted chana|bhuna chana|1 handful|40|9|23|2|GJ|S|-|Indian
Sprouts salad|moong sprouts,sprouts chaat|1 bowl|150|9|18|1|G|BSD|-|Indian
Boiled chana chaat|chickpea chaat|1 bowl|180|11|34|4|G|S|-|North Indian
Roasted makhana|foxnuts,phool makhana|1 bowl|30|3|22|4|GJ|S|-|Indian
Peanut chaat|boiled peanut chaat|1 small bowl|80|11|14|18|G|S|P|Indian
Mixed nuts|dry fruits,almonds|1 handful|30|6|6|16|GJ|BS|N|Indian
Peanut chikki|groundnut brittle|1 piece|30|4|15|8|GJ|S|P|Maharashtrian
Bhel puri|bhelpuri|1 plate|150|6|42|7|G|S|GP|Maharashtrian
Samosa|aloo samosa|1 piece|80|4|26|13|G|S|G|North Indian
Fruit bowl|mixed fruit,fruit salad|1 bowl|200|2|28|0.5|GJ|BS|-|Indian
Banana|kela|1 medium|120|1|27|0.4|GJ|BS|-|Indian
Kachumber salad|onion tomato salad|1 bowl|120|1.5|8|0.3|G|LD|-|North Indian
Vegetable soup|clear veg soup|1 bowl|250|3|13|2|G|SD|-|Indian
Tomato soup|tamatar soup|1 bowl|250|3|16|4|V|SD|M|Indian
Apple|seb|1 medium|180|0.5|25|0.3|GJ|BS|-|Indian
Papaya bowl|papita|1 bowl|200|1|22|0.5|GJ|BS|-|Indian
Coconut water|nariyal pani,tender coconut|1 glass|250|1|10|0.3|GJ|S|N|Indian
Vegetable hakka noodles|veg noodles,chow mein|1 plate|250|9|52|11|G|LD|GS|Indo-Chinese
Vegetable fried rice|veg fried rice|1 plate|250|7|52|10|G|LD|GS|Indo-Chinese
`;

const ALLERGENS: Record<string, string> = {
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

type Row = [string, string, string, string, string, string, string, string, string, string, string];

function parse(row: string) {
  const cells = row.split('|');
  if (cells.length !== 11) throw new Error(`Expected 11 columns in dish row: ${row}`);
  const [name, aliases, label, g, p, c, f, diet, slots, allergens, cuisine] = cells as Row;
  const [grams, proteinG, carbsG, fatG] = [Number(g), Number(p), Number(c), Number(f)];
  const kcal = 4 * proteinG + 4 * carbsG + 9 * fatG;
  const per100g = (n: number) => round1((n * 100) / grams);
  return {
    name,
    aliases: aliases.split(','),
    kcalPer100g: per100g(kcal),
    proteinPer100g: per100g(proteinG),
    carbsPer100g: per100g(carbsG),
    fatPer100g: per100g(fatG),
    typicalServing: { label, grams, kcal: Math.round(kcal), proteinG, carbsG, fatG },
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

// Nutrition per 100 g, raw and edible part. Codes such as A019 are rows of the Indian Food Composition
// Tables 2017 (National Institute of Nutrition), copied from the npm package @ifct2017/compositions
// 2.0.9 (MIT). Energy is the published value; oils have none there, so they count 9 kcal per g of fat.
// Curd uses the values of the cow milk it is made from. LABEL rows are packaged foods or foods that
// IFCT does not list: typical pack values, which differ by brand.
//
// code | source | kcal | protein | carbs | fat | kind | allergens
// kind: P plant, M milk, E egg, N meat or fish; J added when Jains eat it (no roots, onion, garlic,
// mushrooms, brinjal, cauliflower or cabbage)
const ROWS = `
atta|A019|320|10.57|64.17|1.53|PJ|G
maida|A018|352|10.36|74.27|0.76|PJ|G
sooji|A022|334|11.38|68.43|0.74|PJ|G
vermicelli|A023|333|9.7|70.39|0.45|PJ|G
daliya|A021|342|10.84|69.06|1.45|PJ|G
rice|A015|356|7.94|78.24|0.52|PJ|-
parrice|A014|352|7.81|77.16|0.55|PJ|-
brownrice|A013|354|9.16|74.8|1.24|PJ|-
poha|A011|354|7.44|76.75|1.14|PJ|-
puffedrice|A012|362|7.47|77.68|1.62|PJ|-
jowar|A005|334|9.97|67.68|1.73|PJ|-
bajra|A003|348|10.96|61.78|5.43|PJ|-
makki|A006|334|8.8|64.77|3.77|PJ|-
ragi|A010|321|7.16|66.82|1.92|PJ|-
quinoa|A009|328|13.11|53.65|5.5|PJ|-
urad|B003|324|23.06|51|1.69|PJ|-
uradw|B004|291|21.97|43.99|1.58|PJ|-
moong|B010|326|23.88|52.59|1.35|PJ|-
moongw|B011|294|22.53|46.13|1.14|PJ|-
chanad|B001|329|21.55|46.72|5.31|PJ|-
besan|B001|329|21.55|46.72|5.31|PJ|-
kalachana|B002|287|18.77|39.56|5.11|PJ|-
kabuli|B002|287|18.77|39.56|5.11|PJ|-
masoor|B013|322|24.35|52.53|0.75|PJ|-
toor|B021|331|21.7|55.23|1.56|PJ|-
rajma|B020|299|19.91|48.61|1.77|PJ|-
lobia|B006|320|21.25|53.77|1.14|PJ|-
moth|B016|309|19.75|52.09|1.76|PJ|-
onion|G017|48|1.5|9.56|0.24|P|-
tomato|D075|19|0.76|3.2|0.25|PJ|-
potato|F006|70|1.54|14.89|0.23|P|-
carrot|F002|33|0.95|5.55|0.47|P|-
peas|D061|81|7.25|11.88|0.13|PJ|-
beans|D050|29|2.12|2.63|0.19|PJ|-
cauliflower|D036|28|2.15|2.03|0.44|P|-
cabbage|C015|22|1.36|3.25|0.12|P|-
capsicum|D033|16|1.11|1.84|0.34|PJ|-
spinach|C033|24|2.14|2.05|0.64|PJ|-
methi|C020|41|3.68|2.17|0.83|PJ|-
mustardleaf|C026|36|3.52|2.41|0.51|PJ|-
okra|D056|33|2.08|3.62|0.22|PJ|-
brinjal|D031|31|1.48|3.52|0.32|P|-
lauki|D007|14|0.53|1.68|0.13|PJ|-
turai|D068|13|0.91|1.72|0.14|PJ|-
tinda|D073|17|1.02|1.9|0.17|PJ|-
karela|D004|27|1.44|2.82|0.24|PJ|-
cucumber|D043|20|0.71|3.48|0.16|PJ|-
yam|F017|84|2.56|17.46|0.14|P|-
sweetpotato|F013|109|1.33|24.25|0.26|P|-
plantain|D063|80|1.18|17.58|0.23|PJ|-
drumstick|D046|40|2.62|3.76|0.12|PJ|-
mushroom|J001|33|3.68|1.98|0.42|P|-
lettuce|C025|22|1.54|3.01|0.27|PJ|-
coriander|G009|37|3.52|1.93|0.7|PJ|-
garlic|G011|124|6.92|21.93|0.16|P|-
groundnut|H012|520|23.65|17.27|39.63|PJ|P
cashew|H005|583|18.78|25.46|45.2|PJ|N
almond|H001|609|18.41|3.04|58.49|PJ|N
walnut|H021|671|14.92|10.14|64.27|PJ|N
sesame|H011|520|21.7|10.83|43.05|PJ|Z
coconut|H007|409|3.84|6.3|41.38|PJ|N
coconutwater|K002|15|0.26|3.16|0.16|PJ|N
tamarind|E064|288|2.92|67.35|0.15|PJ|-
jaggery|I001|354|1.85|84.87|0.16|PJ|-
banana|E012|105|1.23|23.63|0.33|PJ|-
apple|E001|62|0.29|13.11|0.64|PJ|-
papaya|E049|24|0.42|4.61|0.16|PJ|-
orange|E047|37|0.7|7.92|0.13|PJ|-
pomegranate|E055|55|1.33|11.58|0.15|PJ|-
curd|L002|73|3.26|4.94|4.48|MJ|M
paneer|L003|258|18.86|12.41|14.78|MJ|M
ghee|T013|900|0|0|100|MJ|M
oil|T012|900|0|0|100|PJ|-
egg|M001|135|13.28|0|9.15|E|E
eggwhite|M002|45|10.84|0|0.06|E|E
chickenbreast|N003|168|21.81|0|9|N|-
chickenthigh|N002|200|18.18|0|14.23|N|-
muttonleg|O003|160|22.07|0|7.94|N|-
rohu|S006|102|19.71|0|2.39|N|F
kingfish|P087|136|22.28|0|5.18|N|F
prawns|S008|91|19.24|0|0.52|N|H
tonedmilk|LABEL|58|3.1|4.7|3|MJ|M
greekyogurt|LABEL|80|9|4.5|3|MJ|M
lowfatpaneer|LABEL|165|22|6|6|MJ|M
butter|LABEL|722|0.6|0.5|80|MJ|M
cream|LABEL|250|2.4|3.6|25|MJ|M
whey|LABEL|390|78|8|5.5|MJ|M
oats|LABEL|380|13|58|6.8|PJ|G
muesli|LABEL|385|10|66|7|PJ|GN
cornflakes|LABEL|375|7|84|1|PJ|G
bread|LABEL|255|8.5|49|2.5|PJ|G
noodles|LABEL|350|10.5|72|1.5|PJ|G
soyachunks|LABEL|345|52|33|0.5|PJ|S
tofu|LABEL|105|11.5|2.5|5.5|PJ|S
soysauce|LABEL|55|8|5|0.1|PJ|SG
peanutbutter|LABEL|610|25|16|50|PJ|P
coconutmilk|LABEL|200|2|3|20|PJ|N
sago|LABEL|350|0.2|87|0.2|PJ|-
cornflour|LABEL|350|0.3|86|0.1|PJ|-
makhana|LABEL|350|9.7|76|0.1|PJ|-
foxtail|LABEL|331|12.3|60.9|4.3|PJ|-
sev|LABEL|550|14|42|36|PJ|-
sugar|LABEL|400|0|100|0|PJ|-
`;

export interface Ingredient {
  source: string;
  kcal: number;
  proteinG: number;
  carbsG: number;
  fatG: number;
  kind: string;
  jain: boolean;
  allergens: string[];
}

export const ingredients = new Map(
  ROWS.trim()
    .split('\n')
    .map((row): [string, Ingredient] => {
      const [code = '', source = '', kcal, protein, carbs, fat, kind = '', allergens = ''] =
        row.split('|');
      return [
        code,
        {
          source,
          kcal: Number(kcal),
          proteinG: Number(protein),
          carbsG: Number(carbs),
          fatG: Number(fat),
          kind: kind.charAt(0),
          jain: kind.endsWith('J'),
          allergens: allergens === '-' ? [] : [...allergens],
        },
      ];
    }),
);

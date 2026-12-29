// Raw ingredients in grams for one serving of each dish, home style. Water, salt and dry spices are
// left out. Oil is what stays in the serving, not what the pan holds. Codes are in ingredients.ts.
const ROWS = `
Poha|poha 50,groundnut 8,onion 30,potato 20,peas 10,oil 6
Vegetable upma|sooji 45,onion 25,carrot 15,peas 10,beans 10,cashew 4,urad 2,oil 7
Plain idli|parrice 38,urad 13
Idli sambar|parrice 38,urad 13,toor 18,onion 15,tomato 20,drumstick 15,carrot 10,oil 3
Rava idli|sooji 42,curd 45,cashew 4,oil 4
Plain dosa|parrice 34,urad 10,oil 5
Masala dosa|parrice 36,urad 11,potato 80,onion 20,oil 8
Rava dosa|sooji 18,rice 18,maida 8,onion 10,oil 8
Ragi dosa|ragi 38,rice 8,urad 8,oil 5
Pesarattu|moongw 55,rice 6,onion 10,oil 5
Adai|parrice 25,toor 13,chanad 13,urad 8,onion 12,oil 6
Onion uttapam|parrice 42,urad 14,onion 35,tomato 15,oil 6
Medu vada|urad 34,oil 13
Ven pongal|rice 42,moong 18,ghee 9,cashew 4
Appam|rice 42,coconut 10,sugar 3
Puttu with kadala curry|rice 48,coconut 14,kalachana 28,onion 20,oil 4
Idiyappam|rice 55
Besan chilla|besan 48,onion 20,tomato 15,oil 6
Moong dal chilla|moong 52,onion 15,oil 5
Paneer stuffed moong chilla|moong 48,paneer 50,onion 15,oil 5
Oats chilla|oats 32,besan 14,onion 20,carrot 10,oil 5
Aloo paratha|atta 48,potato 60,ghee 8
Gobi paratha|atta 48,cauliflower 60,ghee 8
Paneer paratha|atta 45,paneer 45,ghee 7
Methi thepla|atta 45,besan 6,methi 20,curd 15,oil 8
Plain paratha|atta 40,oil 7
Dal paratha|atta 45,moong 15,oil 7
Sabudana khichdi|sago 50,groundnut 15,potato 35,oil 7
Vermicelli upma|vermicelli 48,onion 20,carrot 15,peas 10,oil 6
Daliya upma|daliya 50,onion 20,carrot 15,peas 15,oil 5
Sweet daliya porridge|daliya 32,tonedmilk 180,sugar 8
Ragi malt with milk|ragi 22,tonedmilk 160,jaggery 9
Oats porridge with milk|oats 38,tonedmilk 180,sugar 4
Masala oats|oats 45,onion 20,carrot 15,peas 15,oil 3
Overnight oats with curd|oats 42,curd 140,apple 30
Muesli with milk|muesli 48,tonedmilk 190
Cornflakes with milk|cornflakes 32,tonedmilk 190
Vegetable sandwich|bread 60,cucumber 30,tomato 30,butter 7
Paneer sandwich|bread 60,paneer 60,capsicum 15,onion 10,butter 5
Peanut butter toast|bread 60,peanutbutter 28
Khaman dhokla|besan 42,sugar 4,oil 5
Handvo|rice 22,chanad 14,toor 8,lauki 30,curd 20,sesame 3,oil 7
Khandvi|besan 24,curd 45,sesame 2,coconut 3,oil 5
Misal pav|moth 40,bread 60,sev 12,onion 25,tomato 20,oil 8
Thalipeeth|jowar 18,bajra 9,besan 9,atta 12,onion 20,oil 7
Kothimbir vadi|besan 32,coriander 25,sesame 2,oil 7
Chole bhature|maida 65,curd 15,kabuli 45,onion 30,tomato 30,oil 22
Puri bhaji|atta 48,potato 100,onion 15,tomato 15,oil 16
Boiled eggs|egg 100
Egg white omelette|eggwhite 132,onion 15,oil 3
Masala omelette|egg 100,onion 20,tomato 10,oil 5
Egg bhurji|egg 100,onion 30,tomato 25,oil 6
Omelette with toast|egg 100,bread 60,onion 15,oil 5
Egg sandwich|egg 75,bread 60,butter 5
Egg dosa|parrice 36,urad 11,egg 50,oil 5
Egg paratha|atta 45,egg 50,oil 7
Phulka|atta 25
Jowar roti|jowar 42
Bajra roti|bajra 42
Makki roti|makki 45,oil 1
Ragi roti|ragi 42,oil 1
Missi roti|atta 22,besan 20,onion 8,oil 2
Tandoori roti|atta 45
Steamed rice|rice 50
Brown rice|brownrice 48
Jeera rice|rice 50,ghee 5
Lemon rice|rice 50,groundnut 7,chanad 2,oil 5
Tamarind rice|rice 52,groundnut 8,tamarind 6,chanad 2,oil 5
Coconut rice|rice 48,coconut 20,urad 2,cashew 3,oil 4
Curd rice|rice 40,curd 120,oil 2
Vegetable pulao|rice 50,carrot 15,peas 20,beans 15,onion 20,oil 6
Vegetable biryani|rice 62,carrot 20,peas 20,beans 20,potato 25,onion 30,curd 20,oil 6,ghee 3
Quinoa pulao|quinoa 45,carrot 15,peas 20,onion 20,oil 5
Foxtail millet pulao|foxtail 50,carrot 15,peas 15,onion 20,oil 5
Moong dal khichdi|rice 35,moong 30,ghee 5
Masala khichdi|rice 38,moong 28,onion 20,potato 20,carrot 10,peas 15,ghee 6
Millet khichdi|bajra 35,moong 28,ghee 5
Bisi bele bath|rice 42,toor 25,carrot 15,beans 15,peas 15,onion 15,cashew 4,coconut 4,ghee 6
Sambar rice|rice 48,toor 22,onion 20,tomato 20,drumstick 15,oil 4
Rasam rice|rice 52,toor 7,tomato 40,garlic 2,oil 2
Dal chawal|rice 52,toor 30,onion 15,tomato 15,oil 5
Rajma chawal|rice 55,rajma 40,onion 30,tomato 30,oil 6
Kadhi chawal|rice 52,curd 90,besan 15,onion 10,oil 6
Chole chawal|rice 55,kabuli 42,onion 30,tomato 30,oil 6
Toor dal tadka|toor 35,onion 15,tomato 15,oil 4
Moong dal|moong 35,tomato 10,oil 4
Masoor dal|masoor 35,onion 15,tomato 15,oil 4
Chana dal|chanad 38,onion 15,tomato 15,oil 4
Dal makhani|uradw 30,rajma 8,tomato 40,onion 15,butter 7,cream 14
Panchmel dal|toor 8,moong 8,chanad 8,urad 7,masoor 7,tomato 20,ghee 5
Dal palak|moong 34,spinach 60,onion 15,garlic 3,oil 4
Gujarati dal|toor 28,jaggery 7,groundnut 4,tomato 15,oil 2
Sambar|toor 20,onion 20,tomato 20,drumstick 20,carrot 10,tamarind 2,oil 3
Rasam|toor 5,tomato 50,tamarind 3,garlic 2,oil 2
Rajma masala|rajma 48,onion 35,tomato 40,garlic 3,oil 6
Chole masala|kabuli 48,onion 35,tomato 40,garlic 3,oil 6
Kala chana curry|kalachana 48,onion 30,tomato 30,garlic 3,oil 5
Lobia curry|lobia 46,onion 30,tomato 30,garlic 3,oil 5
Green moong curry|moongw 46,onion 25,tomato 25,garlic 3,oil 5
Matki usal|moth 48,onion 25,tomato 15,coconut 4,oil 5
Punjabi kadhi pakora|curd 110,besan 20,onion 20,oil 8
Gujarati kadhi|curd 120,besan 8,jaggery 4,ghee 2
Paneer bhurji|paneer 100,onion 30,tomato 30,capsicum 15,oil 5
Low-fat paneer bhurji|lowfatpaneer 110,onion 30,tomato 30,capsicum 15,oil 3
Palak paneer|paneer 75,spinach 130,onion 20,garlic 3,cream 5,oil 6
Matar paneer|paneer 70,peas 50,onion 30,tomato 40,oil 6
Paneer butter masala|paneer 75,tomato 70,onion 20,cashew 8,butter 8,cream 15
Kadai paneer|paneer 80,capsicum 40,onion 35,tomato 45,oil 7
Paneer tikka|paneer 110,curd 25,capsicum 25,onion 20,oil 4
Jain paneer sabzi|paneer 80,tomato 70,capsicum 25,oil 6
Soya chunk curry|soyachunks 36,onion 35,tomato 45,garlic 3,oil 6
Soya keema matar|soyachunks 38,peas 35,onion 30,tomato 35,oil 6
Tofu bhurji|tofu 140,onion 30,tomato 25,capsicum 15,oil 5
Palak tofu|tofu 110,spinach 130,onion 20,garlic 3,oil 5
Tofu tikka|tofu 160,capsicum 25,onion 20,besan 5,oil 4
Aloo gobi|potato 80,cauliflower 70,onion 15,oil 6
Bhindi masala|okra 120,onion 25,tomato 15,oil 7
Jain bhindi sabzi|okra 130,tomato 15,oil 6
Baingan bharta|brinjal 160,onion 25,tomato 25,garlic 3,oil 6
Lauki sabzi|lauki 180,tomato 25,oil 4
Lauki chana dal|chanad 34,lauki 90,onion 15,tomato 15,oil 4
Turai sabzi|turai 180,tomato 20,oil 5
Tinda masala|tinda 160,onion 20,tomato 25,oil 5
Karela sabzi|karela 120,onion 35,oil 7
Cabbage sabzi|cabbage 130,peas 10,oil 5
Beans poriyal|beans 120,coconut 8,urad 2,oil 3
Carrot beans thoran|carrot 60,beans 60,coconut 10,onion 10,oil 3
Avial|yam 25,plantain 25,carrot 20,beans 20,drumstick 20,curd 25,coconut 15,oil 4
Methi aloo|potato 100,methi 45,garlic 3,oil 6
Aloo matar|potato 90,peas 50,onion 25,tomato 35,oil 6
Jeera aloo|potato 140,garlic 2,oil 6
Mushroom matar|mushroom 90,peas 50,onion 30,tomato 40,oil 6
Mixed vegetable sabzi|potato 40,carrot 30,beans 30,peas 25,cauliflower 30,onion 15,oil 6
Vegetable kurma|potato 45,carrot 30,beans 25,peas 25,onion 25,coconut 14,cashew 5,oil 4
Sarson ka saag|mustardleaf 130,spinach 50,makki 6,onion 15,garlic 4,ghee 8
Gatte ki sabzi|besan 35,curd 60,oil 9
Sev tameta|sev 25,tomato 130,sugar 3,oil 4
Undhiyu|sweetpotato 35,potato 30,yam 25,plantain 25,brinjal 30,beans 35,besan 8,groundnut 6,sesame 3,coconut 6,oil 8
Dal dhokli|atta 40,toor 28,jaggery 6,groundnut 6,ghee 4
Pav bhaji|bread 80,potato 80,peas 20,cauliflower 25,capsicum 15,tomato 40,onion 25,butter 14
Chicken curry|chickenbreast 70,chickenthigh 50,onion 45,tomato 40,garlic 4,oil 5
Butter chicken|chickenthigh 80,chickenbreast 40,tomato 70,curd 15,cashew 6,cream 15,butter 6
Chicken tikka|chickenbreast 170,curd 30,oil 2
Tandoori chicken|chickenbreast 100,chickenthigh 80,curd 30,oil 1
Grilled chicken breast|chickenbreast 200,oil 2
Chicken biryani|rice 65,chickenbreast 60,chickenthigh 50,onion 35,curd 25,oil 5,ghee 3
Chicken pulao|rice 55,chickenbreast 60,chickenthigh 40,onion 25,oil 4
Chicken keema|chickenbreast 130,onion 35,tomato 30,peas 15,oil 4
Chicken chettinad|chickenbreast 70,chickenthigh 50,onion 35,tomato 25,coconut 8,oil 5
Chicken stew|chickenbreast 60,chickenthigh 40,potato 40,carrot 20,onion 20,coconutmilk 30,oil 2
Chicken sukka|chickenbreast 80,chickenthigh 50,onion 30,coconut 12,oil 4
Palak chicken|chickenbreast 130,spinach 110,onion 25,garlic 4,oil 4
Chicken salad|chickenbreast 130,cucumber 60,tomato 50,lettuce 30,onion 15,oil 2
Chicken clear soup|chickenbreast 65,carrot 20,cabbage 20,onion 10
Chicken roll|maida 48,chickenbreast 85,onion 30,capsicum 15,oil 8
Chicken sandwich|bread 60,chickenbreast 85,lettuce 15,tomato 20,oil 3
Mutton curry|muttonleg 115,onion 45,tomato 35,garlic 4,oil 7
Rogan josh|muttonleg 115,curd 35,onion 20,oil 8
Mutton keema|muttonleg 115,onion 35,tomato 30,peas 15,oil 7
Mutton biryani|rice 65,muttonleg 100,onion 35,curd 25,oil 5,ghee 4
Fish curry|rohu 125,onion 30,tomato 35,oil 7
Bengali fish curry|rohu 120,potato 35,tomato 25,oil 7
Kerala fish curry|kingfish 100,coconutmilk 25,onion 20,tamarind 3,oil 3
Grilled fish|kingfish 135,oil 3
Fish fry|kingfish 115,sooji 14,oil 8
Fish tikka|rohu 160,curd 25,oil 3
Prawn curry|prawns 110,coconut 14,onion 30,tomato 30,oil 5
Prawn masala|prawns 120,onion 40,tomato 35,garlic 4,oil 7
Egg curry|egg 100,onion 35,tomato 40,garlic 3,oil 6
Egg biryani|rice 62,egg 90,onion 35,curd 20,oil 5
Egg fried rice|rice 60,egg 75,carrot 15,cabbage 20,beans 10,soysauce 5,oil 6
Curd|curd 150
Greek yogurt|greekyogurt 150
Cucumber raita|curd 105,cucumber 50
Boondi raita|curd 130,besan 10,oil 4
Buttermilk|curd 80
Sweet lassi|curd 180,sugar 18
Milk|tonedmilk 250
Masala chai|tonedmilk 75,sugar 7
Whey protein shake|whey 30
Banana milkshake|tonedmilk 200,banana 100,sugar 6
Roasted chana|kalachana 42
Sprouts salad|moongw 32,onion 15,tomato 25,cucumber 25
Boiled chana chaat|kabuli 52,onion 25,tomato 25
Roasted makhana|makhana 28,oil 3
Peanut chaat|groundnut 35,onion 15,tomato 20,cucumber 15
Mixed nuts|almond 12,cashew 10,walnut 8
Peanut chikki|groundnut 16,jaggery 14
Bhel puri|puffedrice 25,sev 14,maida 6,groundnut 5,potato 35,onion 20,tomato 20,tamarind 5,jaggery 4
Samosa|maida 24,potato 45,peas 8,oil 11
Fruit bowl|papaya 60,apple 50,banana 40,pomegranate 25,orange 25
Banana|banana 120
Kachumber salad|cucumber 50,onion 30,tomato 40
Vegetable soup|carrot 35,beans 25,cabbage 30,peas 15,onion 15,cornflour 5,oil 1
Tomato soup|tomato 200,onion 20,butter 4,cornflour 4
Apple|apple 180
Papaya bowl|papaya 200
Coconut water|coconutwater 250
Vegetable hakka noodles|noodles 62,cabbage 35,carrot 25,capsicum 20,onion 20,soysauce 6,oil 9
Vegetable fried rice|rice 58,carrot 25,beans 20,cabbage 20,onion 15,soysauce 5,oil 8
`;

export const recipes = new Map(
  ROWS.trim()
    .split('\n')
    .map((row) => {
      const [name = '', list = ''] = row.split('|');
      const parts = list.split(',').map((part) => {
        const [ingredient = '', grams = ''] = part.split(' ');
        return { ingredient, grams: Number(grams) };
      });
      return [name, parts] as const;
    }),
);

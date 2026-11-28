export interface Ingredient {
  nameHindi: string;
  nameEnglish: string;
  quantity: number;
}

export const ingredients: Ingredient[] = [
  { nameHindi: 'बबूल की फली या छाल', nameEnglish: 'Babool pod or bark', quantity: 12 },
  { nameHindi: 'नीम', nameEnglish: 'Neem', quantity: 10 },
  { nameHindi: 'गाय के कंडे की भस्म', nameEnglish: 'Cow-dung ash', quantity: 10 },
  { nameHindi: 'गेरु या गेरुका', nameEnglish: 'Red ochre', quantity: 6 },
  { nameHindi: 'मुलेठी', nameEnglish: 'Licorice', quantity: 5 },
  { nameHindi: 'आंवला', nameEnglish: 'Amla', quantity: 4 },
  { nameHindi: 'बहेड़ा', nameEnglish: 'Baheda', quantity: 4 },
  { nameHindi: 'हरड़', nameEnglish: 'Haritaki', quantity: 4 },
  { nameHindi: 'अपामार्ग या चिरचिटा', nameEnglish: 'Prickly chaff flower', quantity: 4 },
  { nameHindi: 'अमरूद के पत्ते', nameEnglish: 'Guava leaves', quantity: 3 },
  { nameHindi: 'जामुन की गुठली', nameEnglish: 'Jamun seed', quantity: 3 },
  { nameHindi: 'सौंफ', nameEnglish: 'Fennel', quantity: 3 },
  { nameHindi: 'सेंधा नमक', nameEnglish: 'Rock salt', quantity: 3 },
  { nameHindi: 'हल्दी पाउडर', nameEnglish: 'Turmeric powder', quantity: 3 },
  { nameHindi: 'माजूफल', nameEnglish: 'Majuphal', quantity: 2.5 },
  { nameHindi: 'पुदीना', nameEnglish: 'Mint', quantity: 2.5 },
  { nameHindi: 'लौंग', nameEnglish: 'Clove', quantity: 2 },
  { nameHindi: 'दालचीनी', nameEnglish: 'Cinnamon', quantity: 2 },
  { nameHindi: 'इलायची', nameEnglish: 'Cardamom', quantity: 2 },
  { nameHindi: 'तेजपत्ता', nameEnglish: 'Bay leaf', quantity: 1.5 },
  { nameHindi: 'अकरकरा', nameEnglish: 'Akarkara', quantity: 1.5 },
  { nameHindi: 'काला नमक', nameEnglish: 'Black salt', quantity: 1.5 },
  { nameHindi: 'तुलसी', nameEnglish: 'Tulsi', quantity: 1.5 },
  { nameHindi: 'मोरिंगा या सहजन के पत्ते', nameEnglish: 'Moringa leaves', quantity: 1.5 },
  { nameHindi: 'शीशम के पत्ते', nameEnglish: 'Shisham leaves', quantity: 1 },
  { nameHindi: 'पान के पत्ते (सूखे)', nameEnglish: 'Dried betel leaves', quantity: 1 },
  { nameHindi: 'सोंठ', nameEnglish: 'Dry ginger', quantity: 1 },
  { nameHindi: 'अजवाइन', nameEnglish: 'Carom seeds', quantity: 1 },
  { nameHindi: 'पीपल के पत्ते', nameEnglish: 'Pipal leaves', quantity: 1 },
  { nameHindi: 'कासनी', nameEnglish: 'Chicory', quantity: 1 },
  { nameHindi: 'मेथीदाना', nameEnglish: 'Fenugreek seeds', quantity: 1 },
  { nameHindi: 'काली मिर्च', nameEnglish: 'Black pepper', quantity: 0.5 },
  { nameHindi: 'अनार की छाल का चारकोल', nameEnglish: 'Pomegranate peel charcoal', quantity: 0.5 },
  { nameHindi: 'भुनी हुई फिटकरी', nameEnglish: 'Roasted alum', quantity: 0.5 },
  { nameHindi: 'बेकिंग सोडा', nameEnglish: 'Baking soda', quantity: 0.5 },
  { nameHindi: 'भीमसेनी कपूर', nameEnglish: 'Bhimseni camphor', quantity: 0.5 }
];

export const suppliedFormulaTotal = ingredients.reduce(
  (total, ingredient) => total + ingredient.quantity,
  0
);

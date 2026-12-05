// Mixed data: some items are easy to find by exact keywords (BM25),
// others only by meaning (dense vectors).
export const menuItems = [
  // --- Keyword-heavy: rare words, names, codes → BM25 wins ---
  {
    name: 'Nduja Pizza',
    description: 'Wood-fired pizza with spicy nduja sausage from Calabria, fior di latte and basil',
    price: 17.5,
    category: 'Pizza',
  },
  {
    name: 'Gochujang Chicken Wings',
    description: 'Crispy wings glazed in gochujang, sesame seeds and spring onion',
    price: 12.95,
    category: 'Starters',
  },
  {
    name: 'Combo C7 Bento Box',
    description: 'Combo C7: teriyaki salmon, edamame, tamagoyaki and steamed rice',
    price: 19.0,
    category: 'Combos',
  },
  {
    name: 'Szechuan Mapo Tofu',
    description: 'Silken tofu in Szechuan peppercorn and doubanjiang sauce with minced pork',
    price: 14.25,
    category: 'Mains',
  },
  {
    name: 'Burrata Caprese',
    description: 'Fresh burrata, heirloom tomatoes, basil oil and aged balsamic',
    price: 13.5,
    category: 'Starters',
  },
  {
    name: 'Shakshuka',
    description: 'Eggs poached in a harissa tomato and pepper sauce, served with za\'atar flatbread',
    price: 11.75,
    category: 'Breakfast',
  },

  // --- Meaning-heavy: plain wording, no special keywords → dense wins ---
  {
    name: 'Grandma\'s Chicken Noodle Soup',
    description: 'A warm, comforting bowl of broth with tender chicken, carrots and egg noodles',
    price: 9.5,
    category: 'Soups',
  },
  {
    name: 'Garden Power Bowl',
    description: 'Quinoa, roasted chickpeas, kale, avocado and lemon tahini dressing, no meat or dairy',
    price: 14.0,
    category: 'Bowls',
  },
  {
    name: 'Molten Chocolate Cake',
    description: 'Rich cake with a gooey centre, served with vanilla ice cream',
    price: 8.95,
    category: 'Desserts',
  },
  {
    name: 'Iced Mango Lassi',
    description: 'Chilled yogurt drink blended with ripe mango and a pinch of cardamom',
    price: 5.5,
    category: 'Drinks',
  },
  {
    name: 'Kids Mini Burger',
    description: 'Small beef patty on a soft bun with mild cheese and a side of fries',
    price: 7.95,
    category: 'Kids',
  },
  {
    name: 'Grilled Sea Bass',
    description: 'Light, lean white fish grilled with olive oil and lemon, served with steamed greens',
    price: 22.0,
    category: 'Seafood',
  },

  // --- Overlap items: test ranking when both methods match ---
  {
    name: 'Spicy Beef Ramen',
    description: 'Rich pork bone broth, chili oil, sliced beef, soft egg and wheat noodles',
    price: 15.5,
    category: 'Noodles',
  },
  {
    name: 'Chicken Tikka Masala',
    description: 'Tandoori chicken in a creamy spiced tomato sauce, served with basmati rice',
    price: 16.0,
    category: 'Mains',
  },
];

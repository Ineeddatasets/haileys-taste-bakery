/**
 * Stand-in for GET /products. Shapes match what the FastAPI layer in the
 * architecture diagram is expected to return from the products table.
 */
export const CATEGORIES = [
  { id: 'all', label: 'Everything' },
  { id: 'bread', label: 'Bread' },
  { id: 'pastry', label: 'Pastry' },
  { id: 'cake', label: 'Cakes' },
  { id: 'cookie', label: 'Cookies' },
  { id: 'drink', label: 'Drinks' },
]

export const PRODUCTS = [
  {
    id: 1, slug: 'dawn-croissant', name: 'Dawn Croissant', category: 'pastry',
    price: 9500, shape: 'croissant', palette: 'butter',
    photo: 'photo-1623334044303-241021148842',
    tagline: 'Twenty-seven layers, laminated cold.',
    description:
      'Cultured French butter folded through an overnight dough, then proved slowly until the layers separate on their own. Baked dark so the outer leaves shatter and the centre stays custardy.',
    allergens: ['Gluten', 'Dairy'], bakeTime: '6:00 AM', stock: 42, rating: 4.9,
    sizes: [{ id: 'single', label: 'Single', delta: 0 }, { id: 'box4', label: 'Box of 4', delta: 28000 }],
    featured: true,
  },
  {
    id: 2, slug: 'country-sourdough', name: 'Country Sourdough', category: 'bread',
    price: 18000, shape: 'boule', palette: 'rye',
    photo: 'photo-1549413468-cd78edb7e75c',
    tagline: 'A 36-hour ferment on a 12-year starter.',
    description:
      'Stone-milled flour, filtered water, sea salt, and time. Nothing else goes in. The long cold ferment builds an open, custardy crumb under a crust that crackles as it cools.',
    allergens: ['Gluten'], bakeTime: '5:30 AM', stock: 18, rating: 5.0,
    sizes: [{ id: 'half', label: 'Half loaf', delta: -8000 }, { id: 'whole', label: 'Whole loaf', delta: 0 }],
    featured: true,
  },
  {
    id: 3, slug: 'morning-baguette', name: 'Morning Baguette', category: 'bread',
    price: 11000, shape: 'baguette', palette: 'butter',
    photo: 'photo-1599819055803-717bba43890f',
    tagline: 'Scored by hand, four clean slashes.',
    description:
      'A lean dough with nothing to hide behind. Steam-injected for the first ten minutes, then dried out hard to set a crust that sings on the cooling rack.',
    allergens: ['Gluten'], bakeTime: '6:30 AM', stock: 30, rating: 4.7,
    sizes: [{ id: 'single', label: 'Single', delta: 0 }, { id: 'pair', label: 'Pair', delta: 9000 }],
  },
  {
    id: 4, slug: 'ube-crown-cake', name: 'Ube Crown Cake', category: 'cake',
    price: 92000, shape: 'cake', palette: 'ube',
    photo: 'photo-1640839954789-ca0049648b18',
    tagline: 'Purple yam, coconut cream, toasted rice.',
    description:
      'Three chiffon layers folded with fresh ube halaya, filled with lightly whipped coconut cream and finished with a rubble of toasted pinipig for texture.',
    allergens: ['Gluten', 'Dairy', 'Egg'], bakeTime: '8:00 AM', stock: 6, rating: 4.9,
    sizes: [{ id: 'six', label: '6 inch', delta: 0 }, { id: 'eight', label: '8 inch', delta: 42000 }],
    featured: true,
  },
  {
    id: 5, slug: 'brown-butter-cupcake', name: 'Brown Butter Cupcake', category: 'cake',
    price: 8500, shape: 'cupcake', palette: 'citrus',
    photo: 'photo-1607478900766-efe13248b125',
    tagline: 'Butter cooked to hazelnut, then whipped.',
    description:
      'The butter is browned until it smells of toasted nuts, chilled back to solid, and whipped into the crumb. Topped with a swiss meringue that holds its edge all day.',
    allergens: ['Gluten', 'Dairy', 'Egg'], bakeTime: '9:00 AM', stock: 24, rating: 4.6,
    sizes: [{ id: 'single', label: 'Single', delta: 0 }, { id: 'box6', label: 'Box of 6', delta: 42000 }],
  },
  {
    id: 6, slug: 'stone-fruit-tart', name: 'Stone Fruit Tart', category: 'pastry',
    price: 16500, shape: 'tart', palette: 'berry',
    photo: 'photo-1620980776848-84ac10194945',
    tagline: 'Whatever the farm picked that morning.',
    description:
      'A sable shell blind-baked to sand, filled with vanilla bean pastry cream and crowned with whichever stone fruit came off the truck at dawn.',
    allergens: ['Gluten', 'Dairy', 'Egg'], bakeTime: '7:30 AM', stock: 14, rating: 4.8,
    sizes: [{ id: 'single', label: 'Single', delta: 0 }],
    featured: true,
  },
  {
    id: 7, slug: 'honey-glazed-doughnut', name: 'Honey Glazed Doughnut', category: 'pastry',
    price: 7500, shape: 'donut', palette: 'citrus',
    photo: 'photo-1597419765826-5b03fa018c18',
    tagline: 'Glazed warm so it sets translucent.',
    description:
      'A brioche-style dough proved twice, fried in small batches, and dipped while still warm in wildflower honey so the glaze sets to a thin lacquer.',
    allergens: ['Gluten', 'Dairy', 'Egg'], bakeTime: '7:00 AM', stock: 36, rating: 4.7,
    sizes: [{ id: 'single', label: 'Single', delta: 0 }, { id: 'box6', label: 'Box of 6', delta: 36000 }],
  },
  {
    id: 8, slug: 'dark-rye-cookie', name: 'Dark Rye Cookie', category: 'cookie',
    price: 6500, shape: 'cookie', palette: 'choco',
    photo: 'photo-1499636136210-6f4ee915583e',
    tagline: 'Rested three days before it ever bakes.',
    description:
      'Dark rye flour and 70% chocolate, rested three days so the flour hydrates fully. Baked with a flake of salt across the top while the centre is still molten.',
    allergens: ['Gluten', 'Dairy', 'Egg'], bakeTime: '10:00 AM', stock: 48, rating: 4.9,
    sizes: [{ id: 'single', label: 'Single', delta: 0 }, { id: 'box12', label: 'Box of 12', delta: 62000 }],
  },
  {
    id: 9, slug: 'cinnamon-morning-roll', name: 'Cinnamon Morning Roll', category: 'pastry',
    price: 10500, shape: 'roll', palette: 'rye',
    photo: 'photo-1585190775852-3e6bb2b80184',
    tagline: 'Cassia, muscovado, cream cheese.',
    description:
      'An enriched dough rolled around cassia and muscovado, baked tight in the tray so the spiral steams itself soft, then finished with a tangy cream cheese glaze.',
    allergens: ['Gluten', 'Dairy', 'Egg'], bakeTime: '7:00 AM', stock: 22, rating: 4.8,
    sizes: [{ id: 'single', label: 'Single', delta: 0 }, { id: 'tray', label: 'Tray of 6', delta: 48000 }],
  },
  {
    id: 10, slug: 'calamansi-macaron', name: 'Calamansi Macaron', category: 'cookie',
    price: 7000, shape: 'macaron', palette: 'citrus',
    photo: 'photo-1558024920-b41e1887dc32',
    tagline: 'Sharp citrus against almond.',
    description:
      'Aged egg whites give the shells their foot. Filled with a calamansi curd sharp enough to cut straight through the almond sweetness.',
    allergens: ['Nuts', 'Egg', 'Dairy'], bakeTime: '11:00 AM', stock: 40, rating: 4.5,
    sizes: [{ id: 'single', label: 'Single', delta: 0 }, { id: 'box9', label: 'Box of 9', delta: 49000 }],
  },
  {
    id: 11, slug: 'milk-pan-loaf', name: 'Milk Pan Loaf', category: 'bread',
    price: 14000, shape: 'loaf', palette: 'cream',
    photo: 'photo-1598373182133-52452f7691ef',
    tagline: 'Tangzhong, so it stays soft for days.',
    description:
      'Built on a cooked flour paste that locks moisture into the crumb. Pillowy enough to pull apart with your fingers and still soft on the third morning.',
    allergens: ['Gluten', 'Dairy'], bakeTime: '6:00 AM', stock: 20, rating: 4.8,
    sizes: [{ id: 'single', label: 'Single', delta: 0 }],
  },
  {
    id: 12, slug: 'chocolate-eclair', name: 'Chocolate Eclair', category: 'pastry',
    price: 12000, shape: 'eclair', palette: 'choco',
    photo: 'photo-1670842587191-ed85f53670c9',
    tagline: 'Choux dried hard, filled to order.',
    description:
      'The shells are dried out properly so they never go soft, then piped with dark chocolate creme patissiere the moment you order and dipped in tempered couverture.',
    allergens: ['Gluten', 'Dairy', 'Egg'], bakeTime: '9:30 AM', stock: 16, rating: 4.7,
    sizes: [{ id: 'single', label: 'Single', delta: 0 }, { id: 'box4', label: 'Box of 4', delta: 34000 }],
  },
  {
    id: 13, slug: 'matcha-cream-tart', name: 'Matcha Cream Tart', category: 'pastry',
    price: 17000, shape: 'tart', palette: 'matcha',
    photo: 'photo-1759324351433-c5a1063f8ac6',
    tagline: 'Ceremonial grade, whisked not folded.',
    description:
      'Ceremonial grade matcha whisked into a white chocolate ganache, set in a shell of almond sable and dusted just before it leaves the counter.',
    allergens: ['Gluten', 'Dairy', 'Nuts'], bakeTime: '8:30 AM', stock: 12, rating: 4.6,
    sizes: [{ id: 'single', label: 'Single', delta: 0 }],
  },
  {
    id: 14, slug: 'seeded-rye-boule', name: 'Seeded Rye Boule', category: 'bread',
    price: 19500, shape: 'boule', palette: 'choco',
    photo: 'photo-1534620808146-d33bb39128b2',
    tagline: 'Sunflower, flax, and cracked rye.',
    description:
      'A dense, dark loaf soaked with sunflower and flax the night before. Keeps for a week and only gets better under butter.',
    allergens: ['Gluten', 'Seeds'], bakeTime: '5:30 AM', stock: 15, rating: 4.7,
    sizes: [{ id: 'whole', label: 'Whole loaf', delta: 0 }],
  },
  {
    id: 15, slug: 'strawberry-shortcake', name: 'Strawberry Shortcake', category: 'cake',
    price: 86000, shape: 'cake', palette: 'berry',
    photo: 'photo-1602663491496-73f07481dbea',
    tagline: 'Barely sweet cream, a lot of fruit.',
    description:
      'Japanese-style sponge brushed with syrup, layered with cream whipped only to soft peaks and more strawberries than the structure strictly allows.',
    allergens: ['Gluten', 'Dairy', 'Egg'], bakeTime: '9:00 AM', stock: 5, rating: 4.9,
    sizes: [{ id: 'six', label: '6 inch', delta: 0 }, { id: 'eight', label: '8 inch', delta: 38000 }],
  },
  {
    id: 16, slug: 'salted-butter-cookie', name: 'Salted Butter Cookie', category: 'cookie',
    price: 5500, shape: 'cookie', palette: 'butter',
    photo: 'photo-1588070141852-b6bed371e15f',
    tagline: 'Three ingredients, nowhere to hide.',
    description:
      'Butter, flour, sugar, and a crust of demerara around the edge. The kind of biscuit that lives or dies on the quality of its butter, so we buy the good stuff.',
    allergens: ['Gluten', 'Dairy'], bakeTime: '10:30 AM', stock: 60, rating: 4.5,
    sizes: [{ id: 'single', label: 'Single', delta: 0 }, { id: 'box12', label: 'Box of 12', delta: 52000 }],
  },
  {
    id: 17, slug: 'barako-cold-brew', name: 'Barako Cold Brew', category: 'drink',
    price: 13000, shape: 'eclair', palette: 'choco',
    photo: 'photo-1517701550927-30cf4ba1dba5',
    tagline: 'Steeped eighteen hours, never heated.',
    description:
      'Single-origin Barako from Batangas, coarse ground and steeped eighteen hours cold. Poured over a single large cube so it never waters down.',
    allergens: [], bakeTime: 'All day', stock: 50, rating: 4.6,
    sizes: [{ id: 'regular', label: 'Regular', delta: 0 }, { id: 'large', label: 'Large', delta: 4000 }],
  },
  {
    id: 18, slug: 'honey-oat-scone', name: 'Honey Oat Scone', category: 'pastry',
    price: 8000, shape: 'cookie', palette: 'cream',
    photo: 'photo-1763390896467-1ca4a95c6261',
    tagline: 'Rough hands make a better scone.',
    description:
      'Cold butter cut in roughly and barely worked, so the layers stay uneven. Brushed with honey the second it comes out of the oven.',
    allergens: ['Gluten', 'Dairy', 'Oats'], bakeTime: '7:30 AM', stock: 26, rating: 4.4,
    sizes: [{ id: 'single', label: 'Single', delta: 0 }, { id: 'box4', label: 'Box of 4', delta: 24000 }],
  },
]

export const JOURNAL = [
  { date: '2026-08-18', title: 'Why our starter gets a name and a feeding schedule', tags: ['Craft'], slug: 'starter' },
  { date: '2026-07-02', title: 'The farm run: sourcing stone fruit within 40 kilometres', tags: ['Sourcing'], slug: 'farm-run' },
  { date: '2026-06-11', title: 'Lamination in a tropical kitchen is a losing fight, mostly', tags: ['Craft', 'Kitchen'], slug: 'lamination' },
  { date: '2026-05-24', title: 'We rebuilt the morning bake schedule around the 6 AM rush', tags: ['Shop'], slug: 'schedule' },
  { date: '2026-04-09', title: 'What eighteen hours of cold steeping does to Barako', tags: ['Coffee'], slug: 'barako' },
  { date: '2026-03-15', title: 'Opening the second oven, and what it changed', tags: ['Shop'], slug: 'second-oven' },
]

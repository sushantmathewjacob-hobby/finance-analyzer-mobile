export interface CategoryRule {
  category: string;
  keywords: string[];
  regexPatterns?: RegExp[];
  color: string;
}

export const CATEGORY_RULES: CategoryRule[] = [
  {
    category: 'Groceries',
    keywords: [
      'whole foods', 'trader joe', 'safeway', 'kroger', 'publix',
      'aldi', 'costco', 'walmart grocery', 'heb', 'wegmans',
      'sprouts', 'food lion', 'stop & shop', 'giant', 'meijer',
      'grocery', 'supermarket', 'fresh market', 'vons', 'ralphs',
      'albertsons', 'market basket', 'winco', 'shoprite', 'lidl',
    ],
    regexPatterns: [
      /grocery/i, /market/i, /supermarket/i,
    ],
    color: '#4CAF50',
  },
  {
    category: 'Restaurants & Dining',
    keywords: [
      'restaurant', 'mcdonald', 'starbucks', 'chipotle', 'subway',
      'doordash', 'grubhub', 'uber eats', 'postmates', 'seamless',
      'chick-fil-a', 'wendy', 'burger king', 'taco bell', 'pizza',
      'sushi', 'cafe', 'coffee', 'diner', 'bistro', 'grill',
      'kitchen', 'eatery', 'bakery', 'dunkin', 'panera', 'domino',
      'kfc', 'sonic', 'arby', 'popeyes', 'panda express', 'jack in the box',
      'dairy queen', 'little caesars', 'five guys', 'wingstop', 'jersey mike',
      'jimmy john', 'buffalo wild', 'olive garden', 'applebee', 'chili',
      'texas roadhouse', 'outback', 'ihop', 'denny', 'cracker barrel',
      'cheese cake factory', 'red lobster', 'longhorn', 'tgi friday',
      'p.f. chang', 'pf chang', 'blue bottle', 'peet', 'tim horton',
    ],
    regexPatterns: [
      /restaurant/i, /cafe/i, /coffee/i, /bar/i, /grill/i, /bistro/i,
      /kitchen/i, /diner/i, /catering/i,
    ],
    color: '#FF9800',
  },
  {
    category: 'Transportation',
    keywords: [
      'uber', 'lyft', 'taxi', 'gas', 'shell', 'chevron', 'exxon',
      'bp ', 'sunoco', 'valero', 'citgo', 'parking', 'toll',
      'transit', 'metro', 'subway fare', 'amtrak', 'megabus',
      'bolt', 'greyhound', 'lime', 'bird', 'scooter', 'train',
      'rail', 'bus', 'ferry', 'ezpass', 'fasTrak', 'clipper',
      'mta', 'bart', 'wmata', 'cta', 'septa', 'mbta',
      'arco', '76', 'marathon', 'speedway', 'wawa', 'sheetz',
      'quik trip', 'pilot', 'flying j', 'loves',
    ],
    regexPatterns: [
      /gas station/i, /service station/i, /parking/i, /toll/i,
    ],
    color: '#2196F3',
  },
  {
    category: 'Shopping',
    keywords: [
      'amazon', 'target', 'walmart', 'best buy', 'apple store',
      'nike', 'nordstrom', 'macys', 'home depot', 'lowes', 'ikea',
      'etsy', 'ebay', 'wayfair', 'zara', 'h&m', 'gap', 'old navy',
      'tj maxx', 'marshalls', 'ross', 'sephora', 'ulta',
      'uniqlo', 'adidas', 'lululemon', 'victoria secret', 'bath & body',
      'cvs', 'walgreens', 'rite aid', 'duane reade', // Moved pharmacies here or Health? Usually Shopping/Health overlap
      'kohls', 'jcpenney', 'dillard', 'bloomingdale', 'saks',
      'neiman marcus', 'bed bath', 'crate & barrel', 'west elm',
      'pottery barn', 'williams sonoma', 'rei', 'dick', 'academy sports',
      'bass pro', 'cabela', 'petco', 'petsmart', 'chewy',
      'gamestop', 'steam', 'playstation', 'xbox', 'nintendo',
    ],
    regexPatterns: [
      /store/i, /shop/i, /mart/i, /outlet/i, /boutique/i,
    ],
    color: '#9C27B0',
  },
  {
    category: 'Subscriptions & Streaming',
    keywords: [
      'netflix', 'spotify', 'hulu', 'disney+', 'hbo', 'youtube premium',
      'apple music', 'amazon prime', 'audible', 'new york times',
      'washington post', 'medium', 'patreon', 'substack',
      'apple tv', 'peacock', 'paramount', 'discovery+',
      'espn', 'sling', 'fubo', 'siriusxm', 'pandora',
      'dropbox', 'google storage', 'icloud', 'microsoft 365',
      'adobe', 'canva', 'figma', 'github', 'zoom', 'slack',
      'chatgpt', 'openai', 'anthropic', 'midjourney',
    ],
    color: '#E91E63',
  },
  {
    category: 'Housing & Utilities',
    keywords: [
      'mortgage', 'home loan', 'housing loan', 'rent', 'hoa',
      'electric', 'water bill', 'gas bill', 'internet', 'comcast',
      'verizon', 'at&t', 't-mobile', 'sprint', 'xfinity', 'spectrum',
      'pg&e', 'con edison', 'duke energy', 'utility', 'sewer',
      'trash', 'waste', 'recycling',
      'geico', 'state farm', 'allstate', 'progressive', // Insurance often grouped with bills or separate
      'liberty mutual', 'usaa', 'anthem', 'aetna', 'cigna',
      'united health', 'humana', 'blue cross',
    ],
    color: '#607D8B',
  },
  {
    category: 'Health & Medical',
    keywords: [
      'pharmacy', 'doctor', 'hospital', 'dental',
      'optometrist', 'urgent care', 'lab corp', 'quest diagnostic',
      'medical', 'health', 'rx', 'prescription',
      'clinic', 'therapist', 'counseling', 'chiropractor',
      'massage', 'spa', 'gym', 'fitness', 'yoga', 'peloton', // Gym often Health or Entertainment
      'planet fitness', 'gold gym', 'equinox', 'anytime fitness',
    ],
    color: '#F44336',
  },
  {
    category: 'Entertainment',
    keywords: [
      'movie', 'cinema', 'theater', 'concert', 'ticketmaster', 'amc',
      'regal', 'bowling', 'arcade', 'museum', 'zoo', 'amusement',
      'golf', 'casino', 'bet', 'draftkings', 'fanduel',
      'eventbrite', 'stubhub', 'seatgeek', 'live nation',
      'disney world', 'universal studios', 'six flags', 'sea world',
    ],
    color: '#FF5722',
  },
  {
    category: 'Travel',
    keywords: [
      'airline', 'delta', 'united', 'american air', 'southwest',
      'jetblue', 'spirit', 'frontier', 'hotel', 'marriott', 'hilton',
      'hyatt', 'airbnb', 'vrbo', 'booking.com', 'expedia', 'kayak',
      'priceline', 'hotels.com', 'orbitz', 'travelocity',
      'cruise', 'royal caribbean', 'carnival', 'norwegian',
      'car rental', 'hertz', 'enterprise', 'avis', 'budget',
      'alamo', 'national', 'thrifty', 'dollar',
    ],
    color: '#00BCD4',
  },
  {
    category: 'Loans',
    keywords: [
      'loan', 'principal', 'interest payment',
      'student loan', 'navient', 'nelnet', 'sallie mae', 'great lakes', 'mohela', 'aidvantage',
      'auto finance', 'toyota financial', 'honda financial', 'ford credit', 'gm financial',
      'personal loan', 'lending club', 'sofi', 'affirm', 'klarna', 'afterpay', 'sezzle',
    ],
    color: '#795548', // Brown
  },
  {
    category: 'Charity & Donations',
    keywords: [
      'charity', 'donation', 'donate', 'foundation', 'nonprofit',
      'goodwill', 'salvation army', 'red cross', 'unicef',
      'doctors without borders', 'st jude', 'united way',
      'cancer society', 'feeding america', 'habitat for humanity',
      'church', 'offering', 'tithe', 'synagogue', 'mosque', 'temple',
      'pbs', 'npr', 'wikipedia', 'patreon', 'gofundme',
    ],
    color: '#E040FB',
  },
  {
    category: 'Kid Care',
    keywords: [
      'babysit', 'nanny', 'daycare', 'tuition', 'school',
      'gymnastics', 'camp', 'lunch money', 'meal plan', 'pediatrician',
      'toys', 'lego', 'carter', 'oshkosh', 'children', 'kid',
      'kumon', 'mathnasium', 'tutor', 'scholastic',
    ],
    color: '#FFC107',
  },
  {
    category: 'Adult Education',
    keywords: [
      'coursera', 'udemy', 'edx', 'pluralsight', 'masterclass', 'skillshare',
      'university', 'college', 'certification', 'exam', 'training',
      'workshop', 'seminar', 'linkedin learning', 'general assembly',
      'bootcamp', 'datacamp', 'codecademy',
    ],
    color: '#009688', // Teal
  },
  {
    category: 'Income',
    keywords: [
      'deposit', 'payroll', 'salary', 'employer', 'direct deposit',
      'refund', 'reimbursement', 'interest', 'dividend',
    ],
    color: '#4CAF50', // Green for income
  },
  {
    category: 'Exclude / Transfer',
    keywords: [
      'transfer', 'payment to', 'payment from', 'credit card payment',
      'online payment', 'mobile payment', 'zelle', 'venmo', 'paypal',
      'cash app', 'chase', 'amex', 'american express', 'citi', 'citibank',
      'capital one', 'discover', 'wellsfargo', 'bank of america', 'autopay',
      'thank you', 'payment thank you',
    ],
    regexPatterns: [
      /payment.*thank you/i, /autopay/i, /credit card/i, /card payment/i,
    ],
    color: '#9E9E9E',
  }
];

export const UNCATEGORIZED_COLOR = '#BDBDBD';
export const UNCATEGORIZED_LABEL = 'Other / Uncategorized';

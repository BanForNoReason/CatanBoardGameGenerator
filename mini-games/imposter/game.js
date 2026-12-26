import { shuffle } from "../players.js";

export const CATEGORIES = {
  "Fast Food Chains": [
    "McDonald's","Burger King","Wendy's","Taco Bell","KFC","Subway","Chick-fil-A","Popeyes","Domino's","Pizza Hut",
    "Little Caesars","Five Guys","In-N-Out","Jack in the Box","Arby's","Chipotle","Panera","Dunkin'","Starbucks","Shake Shack",
  ],
  "Celebrities": [
    "Taylor Swift","Dwayne Johnson","Beyoncé","Drake","Rihanna","Tom Holland","Zendaya","Leonardo DiCaprio","Brad Pitt","Scarlett Johansson",
    "Keanu Reeves","Ryan Reynolds","Emma Watson","Kanye West","Ariana Grande","Billie Eilish","Will Smith","Chris Hemsworth","Timothée Chalamet","Selena Gomez",
  ],
  "Popular Brands": [
    "Nike","Adidas","Apple","Samsung","Google","Microsoft","Amazon","Coca-Cola","Pepsi","Toyota",
    "Honda","Ford","Netflix","Disney","Sony","PlayStation","Xbox","IKEA","Costco","Target",
  ],
  "Breakfast Staples": [
    "Pancakes","Waffles","Oatmeal","Cereal","Bacon","Eggs","Toast","Bagel","Sausage","Hash Browns",
    "French Toast","Granola","Yogurt","Muffin","Smoothie","Coffee","Tea","Orange Juice","Jam","Butter",
  ],
  "Travel & Transit": [
    "Airport","Train Station","Bus Terminal","Subway","Taxi","Ride Share","Passport","Visa","Suitcase","Backpack",
    "Boarding Pass","Gate","Customs","Hotel","Hostel","Map","Itinerary","Rental Car","Ferry","Layover",
  ],
  "Office Life": [
    "Laptop","Email","Meeting","Deadline","Presentation","Whiteboard","Sticky Notes","Printer","Calendar","Inbox",
    "Zoom","Spreadsheet","Headset","Keycard","Badge","Coffee Machine","Notebook","Pen","Cubicle","Slack",
  ],
  "Games & Platforms": [
    "Minecraft","Fortnite","Roblox","Valorant","CS2","League of Legends","Overwatch","Steam","Nintendo","PlayStation",
    "Xbox","Twitch","YouTube","Discord","TikTok","Instagram","Snapchat","Reddit","Spotify","Netflix",
  ],
  "Mythology": [
    "Zeus","Thor","Odin","Loki","Athena","Ares","Hera","Poseidon","Hades","Apollo",
    "Artemis","Hermes","Freya","Anubis","Ra","Isis","Phoenix","Dragon","Pegasus","Kraken",
  ],
  "Hobbies": [
    "Hiking","Camping","Photography","Cooking","Baking","Gardening","Fishing","Knitting","Dancing","Singing",
    "Cycling","Running","Chess","Reading","Writing","Woodworking","Yoga","Skateboarding","Painting","Sculpting",
  ],
};

export const maxImposters = (players) => Math.max(1, Math.min(3, players - 1));
export const isOff = (off, word) => off.includes(word.toLowerCase());

// The same word can sit in two categories, so it counts once and turns off everywhere.
export function pool(cats, off) {
  const seen = new Map();
  for (const cat of cats) for (const word of CATEGORIES[cat] || []) if (!isOff(off, word)) seen.set(word.toLowerCase(), word);
  return [...seen.values()];
}

export function deal({ players, imposters, cats, off, used = [] }, rng = Math.random) {
  const words = pool(cats, off);
  if (players.length < 3 || !words.length) return null;
  let fresh = words.filter((w) => !used.includes(w));
  if (!fresh.length) { fresh = words.filter((w) => w !== used[used.length - 1]); used = []; }
  if (!fresh.length) fresh = words;
  const word = fresh[Math.floor(rng() * fresh.length)];
  const count = Math.min(imposters, maxImposters(players.length));
  const picked = shuffle(players, rng).slice(0, count);
  return {
    word,
    used: [...used, word],
    cards: players.map((name) => ({ name, imposter: picked.includes(name) })),
    first: players[Math.floor(rng() * players.length)],
  };
}

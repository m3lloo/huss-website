/* Port of lib/domain/models/avatar_config.dart. Same palettes, same names, same index meanings. */

export interface AvatarConfig {
  skin: number; hair: number; hairColor: number; shirt: number; pants: number;
  /** Every accessory worn, as a bitmask: bit i is accessory i. */
  accessories: number; body: number; face: number; top: number; bottom: number; shoes: number;
}

export const DEFAULT_AVATAR: AvatarConfig = {
  skin: 0, hair: 0, hairColor: 0, shirt: 0, pants: 0, accessories: 0, body: 0, face: 0, top: 0, bottom: 0, shoes: 0,
};

export const wears = (cfg: AvatarConfig, a: number) => (cfg.accessories & (1 << a)) !== 0;

/** Accessories that sit in the same place, so only one of each can be worn (matches the app). */
export const ACCESSORY_SLOTS = [
  [1, 3, 4, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16, 22, 25, 27, 29],
  [2, 5, 17], [18], [19, 23, 24, 28], [20, 21], [26],
];

const bitsOf = (ids: number[]) => ids.reduce((m, i) => m | (1 << i), 0);
const NECK_BITS = bitsOf([19, 23, 24, 28]);
const HEAD_BITS = bitsOf(ACCESSORY_SLOTS[0]);

/** Puts an accessory on or takes it off; 0 takes everything off. */
export function toggleAccessory(cfg: AvatarConfig, a: number): AvatarConfig {
  if (a <= 0) return { ...cfg, accessories: 0 };
  let mask = cfg.accessories;
  if (wears(cfg, a)) mask &= ~(1 << a);
  else {
    for (const slot of ACCESSORY_SLOTS) if (slot.includes(a)) for (const o of slot) mask &= ~(1 << o);
    mask |= 1 << a;
  }
  return { ...cfg, accessories: mask };
}

export const SKIN_TONES = ["#FFDCB5", "#F6C79A", "#E6A978", "#C98B5E", "#A56B44", "#7A4B30", "#5A3524", "#FFD84D", "#FFE6DA", "#B8E8C8"];
export const HAIR_COLORS = ["#1B1F1C", "#4A2E1B", "#8A5A2B", "#E2B857", "#C2432F", "#CFCFCF", "#3F6FD8", "#E05CA8", "#7A4FE0", "#2FB58A", "#FFB3D1", "#8FE3C4", "#FF8A3D", "#22305E"];
export const SHIRT_COLORS = ["#C7FF63", "#4FD08C", "#4FA8F7", "#FF8A65", "#B56CE0", "#FFC94D", "#F2F2EE", "#8CA0AA", "#E5484D", "#263040", "#FF7EB6", "#14746F", "#FFB3C7", "#A8E6CF", "#CDB4F6", "#1B1F24", "#C9A66B", "#3B3F45", "#7A1F2B", "#EADFC8"];
export const PANTS_COLORS = ["#232B33", "#34507F", "#5A4630", "#6B6F73", "#1D5E4B", "#7A2F3F", "#D8D2C2", "#3A3F8F", "#F4C7D3", "#8A93A6", "#B5651D", "#2E6F5E"];

export const HAIR_STYLES = ["Short", "Flat top", "Long", "Bald", "Bob", "Ponytail", "Bun", "Afro", "Mohawk", "Side sweep", "Pigtails", "Spiky", "Twin buns", "Braid", "Curly", "Pompadour", "Swept back", "Side part", "Topknot"];
export const ACCESSORIES = ["None", "Cap", "Shades", "Headphones", "Crown", "Glasses", "Beanie", "Ribbon", "Cat ears", "Flower", "Headband", "Bunny ears", "Halo", "Horns", "Top hat", "Party hat", "Tiara", "Heart shades", "Moustache", "Scarf", "Backpack", "Wings", "Star clip", "Muffler", "Plaid muffler", "Fedora", "Sword in chest", "Wedding veil", "Bow tie", "Flower crown"];
export const BODIES = ["Boy", "Girl", "Neutral"];
export const FACES = ["Happy", "Grin", "Cool", "Wink", "Wow", "Sweet", "Sleepy", "Sparkle", "Kitty", "Hearts", "Grumpy"];
export const TOPS = ["Tee", "Hoodie", "Jacket", "Stripes", "Tank", "Dress", "Overalls", "Crop", "Sweater", "Sailor", "Puffer", "Overcoat", "Suit jacket", "Blazer", "Armour", "Groom tuxedo", "Wedding gown", "Varsity jacket"];
export const BOTTOMS = ["Jeans", "Shorts", "Skirt", "Joggers", "Cargo", "Leggings", "Tiered", "Bermuda", "Slacks", "Pleated skirt", "Tuxedo trousers"];
export const SHOES = ["Sneakers", "Boots", "Slides", "Hi-tops", "Heels", "Clogs", "Skates", "Dress shoes", "Riding boots", "Bridal heels"];

/** The app's eight accent colours (lib/core/theme/app_colors.dart), dark-theme values. */
export const ACCENTS = [
  { name: "Lime", color: "#C7FF63" }, { name: "Violet", color: "#B69CFF" },
  { name: "Sky", color: "#6CCBFF" }, { name: "Coral", color: "#FF8F7A" },
  { name: "Pink", color: "#FF8FC8" }, { name: "Amber", color: "#FFC857" },
  { name: "Mint", color: "#5CE8C0" }, { name: "Rose", color: "#FF6B8B" },
] as const;

/** Ready-made wedding looks, as in the app's Bride and Groom chips. */
export function asGroom(c: AvatarConfig): AvatarConfig {
  return { ...c, body: c.body === 1 ? 0 : c.body, top: 15, shirt: 15, bottom: 10, pants: 0, shoes: 7, accessories: (c.accessories & ~NECK_BITS & ~HEAD_BITS) | (1 << 28) };
}
export function asBride(c: AvatarConfig): AvatarConfig {
  return { ...c, body: c.body === 0 ? 1 : c.body, top: 16, shirt: 6, bottom: 0, shoes: 9, accessories: (c.accessories & ~NECK_BITS & ~HEAD_BITS) | (1 << 27) };
}

export function avatar(partial: Partial<AvatarConfig> & { accessory?: number }): AvatarConfig {
  const { accessory, ...rest } = partial;
  return { ...DEFAULT_AVATAR, ...rest, accessories: (rest.accessories ?? 0) | (accessory ? 1 << accessory : 0) };
}

/** Ready-made characters for the page's sample friends. */
export const SAMPLE = {
  you: avatar({ skin: 2, hair: 0, hairColor: 1, shirt: 0, pants: 0, face: 1, top: 1, bottom: 0, shoes: 0, accessory: 0, body: 0 }),
  sam: avatar({ skin: 4, hair: 8, hairColor: 6, shirt: 2, pants: 1, face: 2, top: 2, bottom: 3, shoes: 3, accessory: 2, body: 0 }),
  ines: avatar({ skin: 1, hair: 5, hairColor: 4, shirt: 10, pants: 7, face: 5, top: 4, bottom: 2, shoes: 1, accessory: 7, body: 1 }),
  theo: avatar({ skin: 6, hair: 7, hairColor: 0, shirt: 3, pants: 4, face: 3, top: 3, bottom: 1, shoes: 0, accessory: 3, body: 2 }),
};

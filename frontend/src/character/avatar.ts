/* Port of lib/domain/models/avatar_config.dart. Same palettes, same names, same index meanings. */

export interface AvatarConfig {
  skin: number; hair: number; hairColor: number; shirt: number; pants: number;
  accessory: number; body: number; face: number; top: number; bottom: number; shoes: number;
}

export const DEFAULT_AVATAR: AvatarConfig = {
  skin: 0, hair: 0, hairColor: 0, shirt: 0, pants: 0, accessory: 0, body: 0, face: 0, top: 0, bottom: 0, shoes: 0,
};

export const SKIN_TONES = ["#FFDCB5", "#F6C79A", "#E6A978", "#C98B5E", "#A56B44", "#7A4B30", "#5A3524", "#FFD84D", "#FFE6DA", "#B8E8C8"];
export const HAIR_COLORS = ["#1B1F1C", "#4A2E1B", "#8A5A2B", "#E2B857", "#C2432F", "#CFCFCF", "#3F6FD8", "#E05CA8", "#7A4FE0", "#2FB58A", "#FFB3D1", "#8FE3C4", "#FF8A3D", "#22305E"];
export const SHIRT_COLORS = ["#C7FF63", "#4FD08C", "#4FA8F7", "#FF8A65", "#B56CE0", "#FFC94D", "#F2F2EE", "#8CA0AA", "#E5484D", "#263040", "#FF7EB6", "#14746F", "#FFB3C7", "#A8E6CF", "#CDB4F6", "#1B1F24"];
export const PANTS_COLORS = ["#232B33", "#34507F", "#5A4630", "#6B6F73", "#1D5E4B", "#7A2F3F", "#D8D2C2", "#3A3F8F", "#F4C7D3", "#8A93A6", "#B5651D", "#2E6F5E"];

export const HAIR_STYLES = ["Short", "Flat top", "Long", "Bald", "Bob", "Ponytail", "Bun", "Afro", "Mohawk", "Side sweep", "Pigtails", "Spiky", "Twin buns", "Braid", "Curly", "Pompadour"];
export const ACCESSORIES = ["None", "Cap", "Shades", "Headphones", "Crown", "Glasses", "Beanie", "Ribbon", "Cat ears", "Flower", "Headband", "Bunny ears", "Halo", "Horns", "Top hat", "Party hat", "Tiara", "Heart shades", "Moustache", "Scarf", "Backpack", "Wings", "Star clip"];
export const BODIES = ["Boy", "Girl", "Neutral"];
export const FACES = ["Happy", "Grin", "Cool", "Wink", "Wow", "Sweet", "Sleepy", "Sparkle", "Kitty", "Hearts", "Grumpy"];
export const TOPS = ["Tee", "Hoodie", "Jacket", "Stripes", "Tank", "Dress", "Overalls", "Crop", "Sweater", "Sailor", "Puffer"];
export const BOTTOMS = ["Jeans", "Shorts", "Skirt", "Joggers", "Cargo", "Leggings", "Tiered", "Bermuda"];
export const SHOES = ["Sneakers", "Boots", "Slides", "Hi-tops", "Heels", "Clogs", "Skates"];

/** The app's eight accent colours (lib/core/theme/app_colors.dart), dark-theme values. */
export const ACCENTS = [
  { name: "Lime", color: "#C7FF63" }, { name: "Violet", color: "#B69CFF" },
  { name: "Sky", color: "#6CCBFF" }, { name: "Coral", color: "#FF8F7A" },
  { name: "Pink", color: "#FF8FC8" }, { name: "Amber", color: "#FFC857" },
  { name: "Mint", color: "#5CE8C0" }, { name: "Rose", color: "#FF6B8B" },
] as const;

export function avatar(partial: Partial<AvatarConfig>): AvatarConfig {
  return { ...DEFAULT_AVATAR, ...partial };
}

/** Ready-made characters for the page's sample friends. */
export const SAMPLE = {
  you: avatar({ skin: 2, hair: 0, hairColor: 1, shirt: 0, pants: 0, face: 1, top: 1, bottom: 0, shoes: 0, accessory: 0, body: 0 }),
  sam: avatar({ skin: 4, hair: 8, hairColor: 6, shirt: 2, pants: 1, face: 2, top: 2, bottom: 3, shoes: 3, accessory: 2, body: 0 }),
  ines: avatar({ skin: 1, hair: 5, hairColor: 4, shirt: 10, pants: 7, face: 5, top: 4, bottom: 2, shoes: 1, accessory: 7, body: 1 }),
  theo: avatar({ skin: 6, hair: 7, hairColor: 0, shirt: 3, pants: 4, face: 3, top: 3, bottom: 1, shoes: 0, accessory: 3, body: 2 }),
};

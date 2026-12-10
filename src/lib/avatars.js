export const avatarGroups = {
  People: { robin: "Robin", nia: "Nia", theo: "Theo", ari: "Ari" },
  Illustrations: { fox: "Woodland fox", plant: "Little sprout" },
  Abstract: { dunes: "Apricot dunes", orbit: "Orbit" },
  Minimal: { sun: "Sunrise", peak: "Mountain peak" },
};
export const avatarNames = Object.assign({}, ...Object.values(avatarGroups));
export const defaultAvatar = "robin";
export function resolveAvatar(id) {
  return typeof id === "string" && Object.hasOwn(avatarNames, id) ? id : defaultAvatar;
}

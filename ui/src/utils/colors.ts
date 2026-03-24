export const NODE_COLORS = {
  file:      { accent: "#c47055", icon: "📄" }, /* Terracotta */
  component: { accent: "#e08a38", icon: "⚛️" }, /* Amber */
  apiRoute:  { accent: "#b2d8aa", icon: "🔌" }, /* Celadon */
  util:      { accent: "#b2d8aa", icon: "🔧" }, 
  page:      { accent: "#e08a38", icon: "📃" },
  hook:      { accent: "#ffb4ab", icon: "🪝" }, /* Error/Soft Red */
} as const;

export const HTTP_METHOD_COLORS: Record<string, string> = {
  GET: "#b2d8aa",     // Celadon
  POST: "#e08a38",    // Amber
  PUT: "#ffb77b",     // Orange dim
  PATCH: "#c47055",   // Terracotta
  DELETE: "#ffb4ab",  // Soft red
  ALL: "#e1e3dc",     // Bone
};

export function getNodeColor(type: string) {
  return NODE_COLORS[type as keyof typeof NODE_COLORS] ?? NODE_COLORS.file;
}

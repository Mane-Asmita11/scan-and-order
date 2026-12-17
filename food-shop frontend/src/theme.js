// sets the shop's colour, and picks white or dark text, whichever is easier to read on it
export function applyTheme(color) {
  const root = document.documentElement.style;
  root.setProperty("--brand", color);

  const r = parseInt(color.slice(1, 3), 16);
  const g = parseInt(color.slice(3, 5), 16);
  const b = parseInt(color.slice(5, 7), 16);
  const brightness = (r * 299 + g * 587 + b * 114) / 1000;

  root.setProperty("--on-brand", brightness > 150 ? "#16181D" : "#ffffff");
}
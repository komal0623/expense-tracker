export const API = "http://localhost:8080/api/expenses";

export const CATEGORIES = [
  { name: "Food", icon: "🍱", color: "#22f5c8" },
  { name: "Travel", icon: "🚆", color: "#7c5cff" },
  { name: "Bills", icon: "⚡", color: "#ffb84d" },
  { name: "Shopping", icon: "🛍️", color: "#ff4d8d" },
  { name: "Health", icon: "🩺", color: "#38bdf8" },
  { name: "Other", icon: "✨", color: "#9aa4c7" },
];

export const CAT_MAP = Object.fromEntries(CATEGORIES.map((c) => [c.name, c]));
export const MODES = ["UPI", "Cash", "Card"];
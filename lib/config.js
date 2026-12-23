export const BASE_URL = __ENV.BASE_URL || "https://quickpizza.grafana.com";

// Shared demo account published in Grafana's quickpizza repo examples.
// The public demo returns this same token for the default user.
export const DEMO_USERNAME = __ENV.DEMO_USERNAME || "default";
export const DEMO_PASSWORD = __ENV.DEMO_PASSWORD || "default";

export const PIZZA_RESTRICTIONS = {
  maxCaloriesPerSlice: 800,
  mustBeVegetarian: true,
  excludedIngredients: ["anchovies", "bacon"],
  excludedTools: [],
  maxNumberOfToppings: 4,
  minNumberOfToppings: 2,
};

export const JSON_HEADERS = { "Content-Type": "application/json" };

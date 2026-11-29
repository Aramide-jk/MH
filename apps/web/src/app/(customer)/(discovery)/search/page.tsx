import { loadAllMeals } from "@/features/discovery/load";
import { SearchLanding } from "@/features/discovery/search-landing";

export default async function SearchPage() {
  const meals = await loadAllMeals();
  return <SearchLanding firstMeal={meals[0]} />;
}

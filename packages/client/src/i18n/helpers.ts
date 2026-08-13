import type { City, Language, MapDefinition } from "@ttr/shared";

export function cityName(city: City, language: Language): string {
  return language === "ja" ? city.nameJa : city.name;
}

export function cityNameById(map: MapDefinition, cityId: string, language: Language): string {
  const city = map.cities.find((c) => c.id === cityId);
  return city ? cityName(city, language) : cityId;
}

export function mapName(map: MapDefinition, language: Language): string {
  return language === "ja" ? map.nameJa : map.name;
}

import type { LatLngLiteral } from 'leaflet';

const EARTH_RADIUS_KM = 6371;

const toRadians = (deg: number) => (deg * Math.PI) / 180;

export const haversineKm = (a: LatLngLiteral, b: LatLngLiteral): number => {
  const dLat = toRadians(b.lat - a.lat);
  const dLng = toRadians(b.lng - a.lng);
  const lat1 = toRadians(a.lat);
  const lat2 = toRadians(b.lat);

  const sinLat = Math.sin(dLat / 2);
  const sinLng = Math.sin(dLng / 2);

  const c =
    sinLat * sinLat +
    Math.cos(lat1) * Math.cos(lat2) * sinLng * sinLng;
  const d = 2 * Math.atan2(Math.sqrt(c), Math.sqrt(1 - c));

  return EARTH_RADIUS_KM * d;
};


// === lib/geo.ts ===

import { useSimulationStore } from "@/app/store";

/**
 * 从本地或远程 JSON 文件加载人口数据
 * @param url json 文件路径，例如 "/data/alaska_population.json"
 */
export async function loadPopulationFromJson(url: string) {
  const resp = await fetch(url);
  const data: Array<{ lat: number; lng: number; value: number }> = await resp.json();
  const store = useSimulationStore.getState();
  store.normalizeAndSetPopulation(data);
  store.setPopulationReady(true);
}

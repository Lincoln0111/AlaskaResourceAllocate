import type { LatLngLiteral } from 'leaflet';

export type Incident = {
  location: LatLngLiteral | null;
  demand: number;
};

export type StagingArea = {
  id: string;
  name: string;
  location: LatLngLiteral;
  available: number;
};

export type AllocationDecision = {
  stagingId: string;
  stagingName: string;
  distanceKm: number;
  etaMinutes: number;
  quantity: number;
};

export type AllocationResult = {
  demand: number;
  totalSent: number;
  unmet: number;
  averageEtaMinutes: number | null;
  totalDistanceKm: number;
  riskLevel: 'Low' | 'Medium' | 'High';
  decisions: AllocationDecision[];
};

export type Scenario = {
  id: string;
  name: string;
  incident: Incident;
  stagingAreas: StagingArea[];
  savedAt: string;
};


// === types/domain.ts ===

// 原有类型保持不动 ……

// ---------------------- 新增人口热力图类型 ----------------------

/** 人口热力图点位：经纬度 + 权重 */
export type PopulationPoint = {
  lat: number;
  lng: number;
  /** 归一化权重，建议范围 0~10（或 0.2~10） */
  weight: number;
};

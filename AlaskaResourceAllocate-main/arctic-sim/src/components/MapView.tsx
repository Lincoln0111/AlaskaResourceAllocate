import { useEffect, useRef } from 'react';
import L, { LatLngLiteral, Map as LeafletMap, Marker } from 'leaflet';
import 'leaflet/dist/leaflet.css';
import 'leaflet.heat'; // 🔥 引入热力图插件（很重要）
import { useSimulationStore } from '@/app/store';

const ALASKA_CENTER: LatLngLiteral = { lat: 64.2, lng: -149.5 };
const ALASKA_BOUNDS = L.latLngBounds(
  L.latLng(50.0, -179.0),
  L.latLng(72.0, -120.0)
);

const INCIDENT_ICON = L.icon({
  iconUrl:
    'data:image/svg+xml;base64,' +
    'PHN2ZyB4bWxucz0iaHR0cDovL3d3dy53My5vcmcvMjAwMC9zdmciIHdpZHRoPSIzNiIgaGVpZ2h0PSIzNiIgdmlld0JveD0iMCAwIDI0IDI0IiBmaWxsPSJub25lIj48cGF0aCBkPSJNMTIgMkM3LjU4IDIgNCA1LjU4IDQgMTBjMCA1LjI1IDcuMDkgMTIgNy40MiAxMi4zYTEgMSAwIDAgMCAxLjE2IDBDMTIuOTEgMjIgMjAgMTUuMjUgMjAgMTBjMC00LjQyLTMuNTgtOC04LThabTAgMTEuNWEzLjUgMy41IDAgMSAxIDAtNyAzLjUgMy41IDAgMCAxIDAgN1oiIGZpbGw9IiNlZjQ0NDQiLz48L3N2Zz4=',
  iconSize: [36, 36],
  iconAnchor: [18, 36]
});

const STAGING_ICON = L.icon({
  iconUrl:
    'data:image/svg+xml;base64,' +
    'PHN2ZyB4bWxucz0iaHR0cDovL3d3dy53My5vcmcvMjAwMC9zdmciIHdpZHRoPSIzMiIgaGVpZ2h0PSIzMiIgdmlld0JveD0iMCAwIDI0IDI0IiBmaWxsPSJub25lIj48cGF0aCBkPSJNMTIgMmE3IDcgMCAwIDEgNyA3YzAgNC4yLTMuMTEgOS4xNS02LjM1IDEyLjU1YTEgMSAwIDAgMS0xLjMuMDZsLS4xLS4wNkM4LjExIDE4LjE1IDUgMTMuMiA1IDlhNyA3IDAgMCAxIDctN1ptMCA5LjVhMi41IDIuNSAwIDEgMCAwLTUgMi41IDIuNSAwIDAgMCAwIDVaIiBmaWxsPSIjMGVhNWU5Ii8+PC9zdmc+',
  iconSize: [32, 32],
  iconAnchor: [16, 32]
});

export const MapView = () => {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const mapRef = useRef<LeafletMap | null>(null);
  const incidentMarkerRef = useRef<Marker | null>(null);
  const stagingMarkersRef = useRef<Map<string, Marker>>(new Map());

  // 🔥 热力图实例引用（用 any，避免类型噪音）
  const heatRef = useRef<any>(null);

  // === Store 选择器 ===
  const incident = useSimulationStore((state) => state.incident);
  const stagingAreas = useSimulationStore((state) => state.stagingAreas);
  const setIncidentLocation = useSimulationStore((state) => state.setIncidentLocation);
  const addStaging = useSimulationStore((state) => state.addStaging);
  const updateStaging = useSimulationStore((state) => state.updateStaging);

  // 🔥 人口点（需要你在 store 里按之前的指导新增 populationPoints）
  const populationPoints = useSimulationStore((s) => s.populationPoints ?? []);

  // === 地图初始化（只做一次） ===
  useEffect(() => {
    if (mapRef.current || !containerRef.current) return;

    const map = L.map(containerRef.current, {
      center: ALASKA_CENTER,
      zoom: 4,
      minZoom: 3,
      maxZoom: 10,
      maxBounds: ALASKA_BOUNDS,
      maxBoundsViscosity: 1.0,
      zoomControl: false
    });

    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
      attribution: '&copy; OpenStreetMap contributors'
    }).addTo(map);

    L.control.zoom({ position: 'topright' }).addTo(map);

    map.on('click', (event) => {
      const { latlng, originalEvent } = event;
      const isShift = originalEvent instanceof MouseEvent && originalEvent.shiftKey;
      if (isShift) {
        addStaging(latlng);
      } else {
        setIncidentLocation(latlng);
      }
    });

    mapRef.current = map;

    // 组件卸载时清理
    return () => {
      // 清理热力图层
      if (heatRef.current) {
        heatRef.current.remove();
        heatRef.current = null;
      }
      map.remove();
      mapRef.current = null;
    };
  }, [addStaging, setIncidentLocation]);

  // === 事故点 Marker ===
  useEffect(() => {
    if (!mapRef.current) return;
    if (!incident.location) {
      if (incidentMarkerRef.current) {
        incidentMarkerRef.current.removeFrom(mapRef.current);
        incidentMarkerRef.current = null;
      }
      return;
    }
    if (!incidentMarkerRef.current) {
      incidentMarkerRef.current = L
        .marker(incident.location, { icon: INCIDENT_ICON })
        .addTo(mapRef.current);
    } else {
      incidentMarkerRef.current.setLatLng(incident.location);
    }
    mapRef.current.flyTo(incident.location, Math.max(mapRef.current.getZoom(), 5), { duration: 0.6 });
  }, [incident.location]);

  // === 前置点 Markers ===
  useEffect(() => {
    if (!mapRef.current) return;
    const map = mapRef.current;
    const existing = stagingMarkersRef.current;
    const currentIds = new Set(stagingAreas.map((area) => area.id));

    // 移除不存在的
    for (const [id, marker] of Array.from(existing.entries())) {
      if (!currentIds.has(id)) {
        marker.removeFrom(map);
        existing.delete(id);
      }
    }

    // 新增/更新
    stagingAreas.forEach((area) => {
      let marker = existing.get(area.id);
      if (!marker) {
        marker = L.marker(area.location, { draggable: true, icon: STAGING_ICON }).addTo(map);
        marker.on('dragend', (event) => {
          const latLng = event.target.getLatLng();
          updateStaging(area.id, { location: { lat: latLng.lat, lng: latLng.lng } });
        });
        existing.set(area.id, marker);
      }
      marker.setLatLng(area.location);
    });
  }, [stagingAreas, updateStaging]);

  // === 🔥 人口热力图层：创建/更新 ===
  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;

    // 数据为空：移除热力层并返回（避免“空数组”渲染异常）
    if (!populationPoints || populationPoints.length === 0) {
      if (heatRef.current) {
        heatRef.current.remove();
        heatRef.current = null;
      }
      return;
    }

    // 转换为 leaflet.heat 需要的元组 [lat, lng, weight]
    const tuples = populationPoints.map(
      (p) => [p.lat, p.lng, p.weight] as [number, number, number]
    );

    if (!heatRef.current) {
      // @ts-ignore: leaflet.heat augments L with heatLayer
      heatRef.current = (L as any).heatLayer(tuples, {
        radius: 30,
        blur: 20,
        minOpacity: 0.3
      }).addTo(map);
    } else {
      // @ts-ignore
      heatRef.current.setLatLngs(tuples);
    }
  }, [populationPoints]);

  return <div ref={containerRef} className="h-full w-full" />;
};

// === src/components/GoogleMapView.tsx ===
import React, { useMemo } from "react";
import { GoogleMap, HeatmapLayer, useLoadScript } from "@react-google-maps/api";
import { useSimulationStore } from "@/app/store";

const containerStyle = { width: "100%", height: "100%" };
const center = { lat: 64.2, lng: -149.5 };

export default function GoogleMapView() {
  const { isLoaded } = useLoadScript({
    googleMapsApiKey: import.meta.env.VITE_GOOGLE_MAPS_API_KEY as string,
    libraries: ["visualization"],
  });

  const populationPoints = useSimulationStore((s) => s.populationPoints);
  const heatmapData = useMemo(
    () =>
      populationPoints.map((p) => ({
        location: new google.maps.LatLng(p.lat, p.lng),
        weight: p.weight ?? 1,
      })),
    [populationPoints]
  );

  if (!isLoaded) return <div className="h-full w-full">Loading map…</div>;

  return (
    <GoogleMap mapContainerStyle={containerStyle} center={center} zoom={4}>
      {heatmapData.length > 0 && (
        <HeatmapLayer
          data={heatmapData}
          options={{
            radius: 30,
            dissipating: true,
            opacity: 0.7,
          }}
        />
      )}
    </GoogleMap>
  );
}

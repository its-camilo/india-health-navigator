import { useEffect } from "react";
import { MapContainer, TileLayer, Marker, Circle, useMap } from "react-leaflet";
import L from "leaflet";
import "leaflet/dist/leaflet.css";
import type { Facility, RedZone } from "@/types/healthcare";
import { trustHsl } from "@/lib/trust";

interface Props {
  facilities: Facility[];
  redZones: RedZone[];
  selectedId?: number;
  onSelect: (f: Facility) => void;
}

function makePinIcon(score: number, selected: boolean) {
  const color = trustHsl(score);
  return L.divIcon({
    className: "",
    iconSize: [28, 28],
    iconAnchor: [14, 14],
    html: `<div class="trust-pin ${selected ? "selected" : ""}" style="--bg:${color}">${score}</div>`,
  });
}

function FlyToSelected({ facility }: { facility?: Facility }) {
  const map = useMap();
  useEffect(() => {
    if (facility) {
      map.flyTo([facility.lat, facility.lng], 7, { duration: 0.8 });
    }
  }, [facility, map]);
  return null;
}

export function IndiaMap({ facilities, redZones, selectedId, onSelect }: Props) {
  const selected = facilities.find((f) => f.id === selectedId);

  return (
    <div className="absolute inset-0">
      <MapContainer
        center={[22.5, 80]}
        zoom={5}
        minZoom={4}
        maxZoom={12}
        scrollWheelZoom
        className="h-full w-full"
        worldCopyJump={false}
      >
        <TileLayer
          url="https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png"
          attribution='&copy; <a href="https://www.openstreetmap.org/">OSM</a> &copy; <a href="https://carto.com/">CARTO</a>'
          subdomains="abcd"
          maxZoom={19}
        />

        {/* Red zones (medical deserts) */}
        {redZones.map((z) => (
          <Circle
            key={`zone-${z.id}`}
            center={z.center}
            radius={z.radiusKm * 1000}
            pathOptions={{
              color: "hsl(0 80% 58%)",
              weight: 1.5,
              dashArray: "6 6",
              fillColor: "hsl(0 80% 58%)",
              fillOpacity: 0.18,
            }}
          />
        ))}

        {/* Facility pins */}
        {facilities.map((f) => (
          <Marker
            key={f.id}
            position={[f.lat, f.lng]}
            icon={makePinIcon(f.score, f.id === selectedId)}
            eventHandlers={{ click: () => onSelect(f) }}
          />
        ))}

        <FlyToSelected facility={selected} />
      </MapContainer>

      {/* Map legend */}
      <div className="absolute bottom-4 left-4 z-[400] rounded-lg border border-border bg-surface-1/90 backdrop-blur-md p-3 shadow-[var(--shadow-card)]">
        <p className="text-[10px] uppercase tracking-wider text-muted-foreground font-semibold mb-2">
          Trust Score
        </p>
        <div className="space-y-1.5 text-xs">
          {[
            { c: "bg-trust-high", label: ">80 High" },
            { c: "bg-trust-mid", label: "50–80 Caution" },
            { c: "bg-trust-low", label: "30–50 Unverified" },
            { c: "bg-trust-critical", label: "<30 Critical" },
          ].map((x) => (
            <div key={x.label} className="flex items-center gap-2">
              <span className={`h-3 w-3 rounded-full ${x.c}`} />
              <span className="text-foreground/90">{x.label}</span>
            </div>
          ))}
          <div className="pt-2 mt-2 border-t border-border flex items-center gap-2">
            <span className="h-3 w-3 rounded-full bg-trust-critical/30 border border-trust-critical border-dashed" />
            <span className="text-foreground/90">Medical desert zone</span>
          </div>
        </div>
      </div>
    </div>
  );
}

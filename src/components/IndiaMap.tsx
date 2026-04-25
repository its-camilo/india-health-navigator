import { useEffect, useState } from "react";
import { Minus, ShieldCheck } from "lucide-react";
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

const INDIA_BOUNDS: L.LatLngBoundsExpression = [
  [6.0, 68.0],
  [37.5, 97.5],
];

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
  const [legendExpanded, setLegendExpanded] = useState(true);

  return (
    <div className="absolute inset-0">
      <MapContainer
        center={[22.5, 80]}
        zoom={5}
        minZoom={5}
        maxZoom={12}
        zoomControl={false}
        scrollWheelZoom
        className="h-full w-full"
        worldCopyJump={false}
        maxBounds={INDIA_BOUNDS}
        maxBoundsViscosity={1}
      >
        <TileLayer
          url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
          attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
          subdomains="abc"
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
              weight: 1.25,
              dashArray: "6 6",
              fillColor: "hsl(0 80% 58%)",
              fillOpacity: 0.14,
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
      <div className="liquid-glass absolute bottom-4 left-4 z-[400] rounded-xl p-3">
        {legendExpanded ? (
          <div className="mb-2 flex items-center justify-between gap-2">
            <div className="flex min-w-0 items-center gap-1.5 text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">
              <ShieldCheck className="h-3.5 w-3.5 shrink-0" aria-hidden />
              Trust Score
            </div>
            <button
              type="button"
              aria-label="Minimize trust score legend"
              className="shrink-0 rounded p-0.5 text-muted-foreground hover:bg-black/5 hover:text-foreground"
              onClick={() => setLegendExpanded(false)}
            >
              <Minus className="h-3.5 w-3.5" strokeWidth={2.5} />
            </button>
          </div>
        ) : (
          <button
            type="button"
            className="flex w-full items-center gap-1.5 text-left text-[10px] font-semibold uppercase tracking-wider text-muted-foreground hover:text-foreground"
            aria-expanded={false}
            aria-label="Expand trust score legend"
            onClick={() => setLegendExpanded(true)}
          >
            <ShieldCheck className="h-3.5 w-3.5 shrink-0" aria-hidden />
            Trust Score
          </button>
        )}
        {legendExpanded ? (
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
            <div className="pt-2 mt-2 flex items-center gap-2 border-t border-black/5">
              <span className="h-3 w-3 rounded-full bg-trust-critical/30 border border-trust-critical border-dashed" />
              <span className="text-foreground/90">Medical desert zone</span>
            </div>
          </div>
        ) : null}
      </div>
    </div>
  );
}

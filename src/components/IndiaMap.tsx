import { useCallback, useEffect, useState } from "react";
import { Minus, ShieldCheck } from "lucide-react";
import { MapContainer, TileLayer, Marker, Circle, useMap } from "react-leaflet";
import L from "leaflet";
import "leaflet/dist/leaflet.css";
import type { Facility, RedZone } from "@/types/healthcare";
import { trustHsl } from "@/lib/trust";

/** Minimum on-screen ring diameter so desert circles stay visible at low zoom. */
const MIN_DESERT_RING_PX = 16;
/** Cap display radius so boosted rings do not cover the whole subcontinent at zoom 4. */
const MAX_DISPLAY_RADIUS_KM = 320;

function metersPerPixelAt(map: L.Map, lat: number, lng: number): number {
  const ll0 = L.latLng(lat, lng);
  const ll1 = L.latLng(lat + 0.015, lng);
  const p0 = map.latLngToContainerPoint(ll0);
  const p1 = map.latLngToContainerPoint(ll1);
  const px = Math.max(1, p0.distanceTo(p1));
  const earthM = 6371000 * ((0.015 * Math.PI) / 180);
  return earthM / px;
}

function displayRadiusMeters(map: L.Map, zone: RedZone): number {
  const actualM = zone.radiusKm * 1000;
  const mpp = metersPerPixelAt(map, zone.center[0], zone.center[1]);
  const minM = MIN_DESERT_RING_PX * mpp;
  const maxM = MAX_DISPLAY_RADIUS_KM * 1000;
  return Math.min(Math.max(actualM, minM), maxM);
}

function DesertZoneCircles({ redZones }: { redZones: RedZone[] }) {
  const map = useMap();
  const [, setTick] = useState(0);
  const bump = useCallback(() => {
    setTick((t) => t + 1);
  }, []);

  useEffect(() => {
    map.on("zoom zoomend moveend resize", bump);
    return () => {
      map.off("zoom zoomend moveend resize", bump);
    };
  }, [map, bump]);

  void map.getZoom();

  return (
    <>
      {redZones.map((z) => {
        const meters = displayRadiusMeters(map, z);
        return (
          <Circle
            key={`zone-${z.id}`}
            center={z.center}
            radius={meters}
            pathOptions={{
              color: "hsl(0 80% 58%)",
              weight: 1.25,
              dashArray: "6 6",
              fillColor: "hsl(0 80% 58%)",
              fillOpacity: 0.14,
            }}
          />
        );
      })}
    </>
  );
}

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
        minZoom={4}
        maxZoom={18}
        zoomControl={false}
        scrollWheelZoom
        className="h-full w-full"
        worldCopyJump={false}
        maxBounds={INDIA_BOUNDS}
        maxBoundsViscosity={1}
        preferCanvas
      >
        <TileLayer
          url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
          attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
          subdomains="abc"
          maxZoom={19}
        />

        <DesertZoneCircles redZones={redZones} />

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
            <div className="pt-2 mt-2 space-y-1 border-t border-black/5">
              <div className="flex items-center gap-2">
                <span className="h-3 w-3 rounded-full bg-trust-critical/30 border border-trust-critical border-dashed" />
                <span className="text-foreground/90">Medical desert zone</span>
              </div>
              <p className="pl-5 text-[10px] leading-snug text-muted-foreground">
                Ring size may scale up at low zoom so zones stay visible (display
                only).
              </p>
            </div>
          </div>
        ) : null}
      </div>
    </div>
  );
}

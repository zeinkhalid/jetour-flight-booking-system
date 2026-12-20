"use client";

import { useState } from "react";
import { Globe, Plane } from "lucide-react";

import {
  GLOBAL_AIRPORTS,
  estimateFlightMinutes,
  findGlobalAirport,
  formatDuration,
  haversineKm,
  type GlobalAirport,
} from "@/lib/airports/catalog";
import {
  MAP_HEIGHT,
  MAP_WIDTH,
  getWorldDots,
  project,
  routeArcPath,
} from "@/lib/airports/worldMap";
import { cn } from "@/lib/utils";

type Props = {
  from: string;
  to: string;
  onSelectFrom: (code: string) => void;
  onSelectTo: (code: string) => void;
  /** Optional className for outer frame */
  className?: string;
};

const REGIONS = [
  "All",
  "Asia",
  "Europe",
  "North America",
  "South America",
  "Middle East & Africa",
  "Oceania",
] as const;

// Representative global spokes shown radially from the selected origin (Labs-Atlas style).
const RADIAL_HUBS = [
  "JFK", "LAX", "MEX", "BOG", "LIM", "GRU", "EZE",
  "LHR", "CDG", "FRA", "MAD", "ARN", "IST",
  "DXB", "CAI", "JNB", "DEL", "SIN", "MNL", "NRT", "ICN", "SYD", "AKL",
];

// Static precomputed map dots and projected airport nodes (zero per-render allocation).
const WORLD_DOTS = getWorldDots(9.5);
const AIRPORT_NODES = GLOBAL_AIRPORTS.map((airport) => ({
  airport,
  pt: project(airport.lat, airport.lon),
}));
const NODE_BY_CODE = new Map(AIRPORT_NODES.map((n) => [n.airport.code, n]));

/**
 * Interactive Swiss / Labs-Atlas dotted-matrix world route map.
 * Click any global airport node to set origin or destination and visualize
 * live great-circle distance, block time, and radial network vectors.
 */
export default function RouteAtlasMap({
  from,
  to,
  onSelectFrom,
  onSelectTo,
  className,
}: Props) {
  const [mode, setMode] = useState<"from" | "to">(from ? "to" : "from");
  const [region, setRegion] = useState<(typeof REGIONS)[number]>("All");
  const [hoveredCode, setHoveredCode] = useState<string | null>(null);

  const originAirport = findGlobalAirport(from);
  const destAirport = findGlobalAirport(to);
  const hoveredAirport = hoveredCode ? findGlobalAirport(hoveredCode) : undefined;

  const originNode = originAirport ? NODE_BY_CODE.get(originAirport.code) : undefined;
  const destNode = destAirport ? NODE_BY_CODE.get(destAirport.code) : undefined;
  const hoveredNode = hoveredAirport ? NODE_BY_CODE.get(hoveredAirport.code) : undefined;

  // Preview target when hovering another node on the map
  const previewOrigin = mode === "from" && hoveredAirport ? hoveredAirport : originAirport;
  const previewDest = mode === "to" && hoveredAirport ? hoveredAirport : destAirport;
  const previewDistance =
    previewOrigin && previewDest && previewOrigin.code !== previewDest.code
      ? haversineKm(previewOrigin, previewDest)
      : null;
  const previewFlight =
    previewDistance !== null ? estimateFlightMinutes(previewDistance) : null;

  // Radial spokes from the active origin hub (or MNL as calm default hub when none chosen yet).
  const spokeHub = originNode ?? NODE_BY_CODE.get("MNL");
  const spokes = spokeHub
    ? RADIAL_HUBS.filter((code) => code !== spokeHub.airport.code)
        .map((code) => NODE_BY_CODE.get(code))
        .filter((n): n is { airport: GlobalAirport; pt: { x: number; y: number } } => Boolean(n))
    : [];

  const originCode = originAirport?.code;
  const destCode = destAirport?.code;
  const visibleNodes =
    region === "All"
      ? AIRPORT_NODES
      : AIRPORT_NODES.filter(
          (n) =>
            n.airport.region === region ||
            n.airport.code === originCode ||
            n.airport.code === destCode
        );

  function handleNodeClick(code: string) {
    if (mode === "from") {
      onSelectFrom(code);
      if (to === code) onSelectTo("");
      setMode("to");
    } else {
      if (from === code) {
        onSelectFrom(code);
        return;
      }
      onSelectTo(code);
    }
  }

  const activeOriginPt = originNode?.pt;
  const activeDestPt = destNode?.pt;
  const hoverTargetPt =
    mode === "to" && originNode && hoveredNode && hoveredNode.airport.code !== originNode.airport.code
      ? { from: originNode.pt, to: hoveredNode.pt }
      : mode === "from" && destNode && hoveredNode && hoveredNode.airport.code !== destNode.airport.code
        ? { from: hoveredNode.pt, to: destNode.pt }
        : null;

  return (
    <div className={cn("overflow-hidden rounded-xl border border-border bg-background", className)}>
      {/* Top editorial control strip */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border px-4 py-3 sm:px-5">
        <div className="flex flex-wrap items-center gap-2">
          <span
            className="inline-flex items-center gap-1.5 text-[0.6875rem] font-medium uppercase tracking-[0.2em] text-muted-foreground"
            style={{ fontFamily: 'var(--font-board), "Courier New", monospace' }}
          >
            <Globe className="size-3.5 text-brand-ink" aria-hidden />
            Route Atlas
          </span>
          <span aria-hidden className="text-border">|</span>
          <div role="group" aria-label="Map click target" className="inline-flex rounded-md bg-muted p-0.5 text-xs">
            <button
              type="button"
              onClick={() => setMode("from")}
              aria-pressed={mode === "from"}
              className={cn(
                "rounded-[5px] px-2.5 py-1 font-medium transition-colors",
                mode === "from"
                  ? "bg-card text-foreground shadow-xs"
                  : "text-muted-foreground hover:text-foreground"
              )}
            >
              Pick origin{originAirport ? `: ${originAirport.code}` : ""}
            </button>
            <button
              type="button"
              onClick={() => setMode("to")}
              aria-pressed={mode === "to"}
              className={cn(
                "rounded-[5px] px-2.5 py-1 font-medium transition-colors",
                mode === "to"
                  ? "bg-card text-foreground shadow-xs"
                  : "text-muted-foreground hover:text-foreground"
              )}
            >
              Pick destination{destAirport ? `: ${destAirport.code}` : ""}
            </button>
          </div>
        </div>

        {/* Region filter chips */}
        <div className="flex flex-wrap items-center gap-1">
          {REGIONS.map((r) => (
            <button
              key={r}
              type="button"
              onClick={() => setRegion(r)}
              className={cn(
                "rounded-md px-2 py-1 text-[0.6875rem] font-medium transition-colors",
                region === r
                  ? "bg-foreground text-background"
                  : "text-muted-foreground hover:bg-muted hover:text-foreground"
              )}
            >
              {r === "Middle East & Africa" ? "MEA" : r}
            </button>
          ))}
        </div>
      </div>

      {/* Dotted-matrix SVG world map */}
      <div className="relative select-none bg-background px-2 py-3 sm:px-4 sm:py-5">
        <svg
          viewBox={`0 0 ${MAP_WIDTH} ${MAP_HEIGHT}`}
          role="img"
          aria-label="Interactive global route atlas map"
          className="h-auto w-full text-foreground"
        >
          {/* Landmass dot matrix (quiet architectural dot grid) */}
          <g fill="currentColor" opacity="0.2">
            {WORLD_DOTS.map((d, i) => (
              <circle key={i} cx={d.x} cy={d.y} r="2.1" />
            ))}
          </g>

          {/* Subtle radial hub spokes (Labs-Atlas editorial lines) */}
          {spokeHub ? (
            <g fill="none" stroke="currentColor" strokeOpacity={activeOriginPt && activeDestPt ? "0.1" : "0.22"} strokeWidth="0.85">
              {spokes.map((target) => (
                <path
                  key={target.airport.code}
                  d={routeArcPath(spokeHub.pt, target.pt, 0.08)}
                />
              ))}
            </g>
          ) : null}

          {/* Hover preview arc */}
          {hoverTargetPt ? (
            <path
              d={routeArcPath(hoverTargetPt.from, hoverTargetPt.to, 0.16)}
              fill="none"
              stroke="var(--brand-ink)"
              strokeWidth="1.25"
              strokeDasharray="4 4"
              opacity="0.85"
            />
          ) : null}

          {/* Active selected route trajectory with live directional flow */}
          {activeOriginPt && activeDestPt ? (
            <g>
              <path
                d={routeArcPath(activeOriginPt, activeDestPt, 0.18)}
                fill="none"
                stroke="currentColor"
                strokeOpacity="0.28"
                strokeWidth="2.2"
                strokeLinecap="round"
              />
              <path
                d={routeArcPath(activeOriginPt, activeDestPt, 0.18)}
                fill="none"
                stroke="var(--brand-ink)"
                strokeWidth="2"
                strokeDasharray="6 6"
                strokeLinecap="round"
                className="route-arc-flow"
              />
            </g>
          ) : null}

          {/* Interactive airport hub nodes */}
          {visibleNodes.map(({ airport, pt }) => {
            const isFrom = airport.code === originAirport?.code;
            const isTo = airport.code === destAirport?.code;
            const isHover = airport.code === hoveredCode;
            const isActive = isFrom || isTo;
            const isMajorSpoke = RADIAL_HUBS.includes(airport.code);

            return (
              <g
                key={airport.code}
                transform={`translate(${pt.x}, ${pt.y})`}
                onClick={() => handleNodeClick(airport.code)}
                onMouseEnter={() => setHoveredCode(airport.code)}
                onMouseLeave={() => setHoveredCode((c) => (c === airport.code ? null : c))}
                className="cursor-pointer"
                role="button"
                tabIndex={0}
                aria-label={`${airport.city}, ${airport.country} (${airport.code})`}
                onKeyDown={(e) => {
                  if (e.key === "Enter" || e.key === " ") {
                    e.preventDefault();
                    handleNodeClick(airport.code);
                  }
                }}
              >
                {/* Generous invisible hit area for easy clicking */}
                <circle r="10" fill="transparent" />

                {/* Breathing radar ring on active hubs */}
                {isActive ? (
                  <circle
                    r="6.5"
                    fill="none"
                    stroke="var(--brand-ink)"
                    strokeWidth="1.2"
                    className="hub-pulse"
                  />
                ) : null}

                {/* Selection ring */}
                {isActive || isHover ? (
                  <circle
                    r={isActive ? "7.5" : "6"}
                    fill="none"
                    stroke={isActive ? "var(--brand-ink)" : "currentColor"}
                    strokeWidth="1.3"
                    opacity={isActive ? "0.95" : "0.5"}
                    className="transition-all duration-200"
                  />
                ) : null}

                {/* Core airport dot */}
                <circle
                  r={isActive ? "3.8" : isHover ? "3.6" : isMajorSpoke ? "2.6" : "2.0"}
                  fill={isActive ? "var(--brand-ink)" : "currentColor"}
                  opacity={isActive || isHover ? "1" : isMajorSpoke ? "0.78" : "0.45"}
                  className="transition-all duration-200"
                />

                {/* Crisp IATA code label on active or hovered hubs */}
                {isActive || isHover ? (
                  <g transform="translate(0, -11)">
                    <rect
                      x="-22"
                      y="-13"
                      width="44"
                      height="16"
                      rx="3"
                      fill="var(--foreground)"
                    />
                    <text
                      y="-2"
                      textAnchor="middle"
                      fontSize="9.5"
                      fontWeight="600"
                      letterSpacing="0.08em"
                      fill="var(--background)"
                      style={{ fontFamily: 'var(--font-board), "Courier New", monospace' }}
                    >
                      {airport.code}
                    </text>
                  </g>
                ) : null}
              </g>
            );
          })}
        </svg>
      </div>

      {/* Live telemetry footer bar */}
      <div
        className="flex flex-wrap items-center justify-between gap-2 border-t border-border bg-surface px-4 py-2.5 text-xs sm:px-5"
        style={{ fontFamily: 'var(--font-board), "Courier New", monospace' }}
      >
        {previewOrigin && previewDest && previewOrigin.code !== previewDest.code ? (
          <>
            <div className="flex flex-wrap items-center gap-2 text-foreground">
              <span className="font-semibold text-brand-ink">{previewOrigin.code}</span>
              <span className="text-muted-foreground">{previewOrigin.city}</span>
              <Plane className="size-3.5 rotate-90 text-muted-foreground" aria-hidden />
              <span className="font-semibold text-brand-ink">{previewDest.code}</span>
              <span className="text-muted-foreground">{previewDest.city}</span>
            </div>
            {previewDistance !== null && previewFlight ? (
              <div className="flex items-center gap-3 text-muted-foreground tabular-nums">
                <span>{previewDistance.toLocaleString("en-US")} km</span>
                <span>·</span>
                <span>~{formatDuration(previewFlight.minutes)}</span>
                <span>·</span>
                <span>{previewFlight.stops === 0 ? "Nonstop" : "1 stop"}</span>
              </div>
            ) : null}
          </>
        ) : hoveredAirport ? (
          <div className="flex w-full items-center justify-between gap-3">
            <span className="text-foreground">
              <strong className="text-brand-ink">{hoveredAirport.code}</strong> · {hoveredAirport.city}, {hoveredAirport.country}
            </span>
            <span className="text-muted-foreground">
              Click to set {mode === "from" ? "origin" : "destination"}
            </span>
          </div>
        ) : (
          <div className="flex w-full items-center justify-between gap-3 text-muted-foreground">
            <span>{GLOBAL_AIRPORTS.length} global hubs · 6 continents · click any dot to plot a route</span>
            <span className="hidden sm:inline">Live schedule synthesis enabled</span>
          </div>
        )}
      </div>
    </div>
  );
}

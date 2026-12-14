import { useEffect, useRef, useState } from "react";
import mapboxgl from "mapbox-gl";
import "mapbox-gl/dist/mapbox-gl.css";
import { MapPinOff } from "lucide-react";
import { DEFAULT_MAP_CENTER } from "@/lib/constants/issues";
import { cn } from "@/lib/utils";

export type LngLat = { lng: number; lat: number };

type InteractiveProps = {
  mode: "interactive";
  value: LngLat | null;
  onChange: (value: LngLat) => void;
  initialCenter?: LngLat;
  showGeolocate?: boolean;
};

type ReadonlyProps = {
  mode: "readonly";
  value: LngLat;
};

type IssueMapProps = (InteractiveProps | ReadonlyProps) & {
  className?: string;
  "aria-label"?: string;
};

const ACCESS_TOKEN = import.meta.env.VITE_MAPBOX_ACCESS_TOKEN;
const PICKER_ZOOM = 13;
const PINNED_ZOOM = 16;

let webglSupport: boolean | undefined;

// Probed once per page load: each probe creates a GL context, and browsers cap those.
function hasWebGL() {
  if (webglSupport === undefined) {
    try {
      const canvas = document.createElement("canvas");
      webglSupport = !!(
        canvas.getContext("webgl2") ?? canvas.getContext("webgl")
      );
    } catch {
      webglSupport = false;
    }
  }
  return webglSupport;
}

function themeColor() {
  const primary = getComputedStyle(document.documentElement)
    .getPropertyValue("--primary")
    .trim();
  return primary || "#0f766e";
}

/**
 * 3D Mapbox map (pitched camera, terrain, Standard style buildings).
 * "interactive" lets the user click or drag to place a pin; "readonly" shows a fixed pin.
 */
export default function IssueMap(props: IssueMapProps) {
  const { mode, value, className } = props;
  const interactive = mode === "interactive";
  const onChange = interactive ? props.onChange : undefined;
  const showGeolocate = interactive ? (props.showGeolocate ?? true) : false;

  const containerRef = useRef<HTMLDivElement>(null);
  const mapRef = useRef<mapboxgl.Map | null>(null);
  const markerRef = useRef<mapboxgl.Marker | null>(null);
  // Read once, when the map is created; later changes only move the marker.
  const initialViewRef = useRef({
    center:
      value ??
      (interactive ? props.initialCenter : undefined) ??
      DEFAULT_MAP_CENTER,
    zoom: value ? PINNED_ZOOM : PICKER_ZOOM,
  });
  // Latest callback, so the map is not rebuilt whenever the parent re-renders.
  const onChangeRef = useRef(onChange);
  const showGeolocateRef = useRef(showGeolocate);
  const [supported] = useState(hasWebGL);

  useEffect(() => {
    onChangeRef.current = onChange;
  }, [onChange]);

  // Create the map once per mode and tear it down on unmount.
  useEffect(() => {
    const container = containerRef.current;
    if (!container || !ACCESS_TOKEN || !supported) return;

    let map: mapboxgl.Map;
    try {
      map = new mapboxgl.Map({
        container,
        accessToken: ACCESS_TOKEN,
        style: "mapbox://styles/mapbox/standard",
        center: initialViewRef.current.center,
        zoom: initialViewRef.current.zoom,
        pitch: 55,
        bearing: -15,
        // Page and dialog scrolling keep working; zoom with Ctrl/⌘ + scroll.
        cooperativeGestures: true,
      });
    } catch (error) {
      console.error("Could not start the map.", error);
      return;
    }
    mapRef.current = map;

    map.addControl(new mapboxgl.NavigationControl({ visualizePitch: true }));

    map.on("style.load", () => {
      if (!map.getSource("mapbox-dem")) {
        map.addSource("mapbox-dem", {
          type: "raster-dem",
          url: "mapbox://mapbox.mapbox-terrain-dem-v1",
          tileSize: 512,
          maxzoom: 14,
        });
      }
      map.setTerrain({ source: "mapbox-dem", exaggeration: 1.2 });
    });

    if (interactive) {
      map.on("click", (event) => {
        onChangeRef.current?.({ lng: event.lngLat.lng, lat: event.lngLat.lat });
      });

      if (showGeolocateRef.current) {
        const geolocate = new mapboxgl.GeolocateControl({
          positionOptions: { enableHighAccuracy: true },
          // One-off fix, so a later GPS update never moves a pin the user dragged.
          trackUserLocation: false,
          showUserLocation: false,
        });
        geolocate.on("geolocate", (position) => {
          onChangeRef.current?.({
            lng: position.coords.longitude,
            lat: position.coords.latitude,
          });
        });
        map.addControl(geolocate);
      }
    }

    // Covers dialog open animations and layout changes, not just window resizes.
    const observer = new ResizeObserver(() => map.resize());
    observer.observe(container);

    return () => {
      observer.disconnect();
      markerRef.current?.remove();
      markerRef.current = null;
      map.remove();
      mapRef.current = null;
    };
  }, [interactive, supported]);

  // Keep the marker in step with the value without rebuilding the map.
  const lng = value?.lng;
  const lat = value?.lat;
  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;

    if (lng === undefined || lat === undefined) {
      markerRef.current?.remove();
      markerRef.current = null;
      return;
    }

    const marker = markerRef.current;
    if (!marker) {
      const created = new mapboxgl.Marker({
        color: themeColor(),
        draggable: interactive,
      })
        .setLngLat([lng, lat])
        .addTo(map);
      if (interactive) {
        created.on("dragend", () => {
          const position = created.getLngLat();
          onChangeRef.current?.({ lng: position.lng, lat: position.lat });
        });
      }
      markerRef.current = created;
      return;
    }

    marker.setLngLat([lng, lat]);
    if (!interactive) map.flyTo({ center: [lng, lat], zoom: PINNED_ZOOM });
  }, [lng, lat, interactive]);

  const frame = cn(
    "relative h-64 w-full overflow-hidden rounded-lg ring-1 ring-foreground/10",
    className,
  );

  if (!ACCESS_TOKEN || !supported) {
    return (
      <div
        className={cn(
          frame,
          "flex flex-col items-center justify-center gap-2 border border-dashed bg-muted/40 p-4 text-center text-sm text-muted-foreground ring-0",
        )}
      >
        <MapPinOff className="size-5" aria-hidden />
        <p>The map is not available right now.</p>
        {import.meta.env.DEV && !ACCESS_TOKEN && (
          <p className="text-xs">
            Set VITE_MAPBOX_ACCESS_TOKEN in frontend/.env.local
          </p>
        )}
      </div>
    );
  }

  return (
    <div
      ref={containerRef}
      className={frame}
      role="region"
      aria-label={
        props["aria-label"] ??
        (interactive
          ? "Map: click to pin the issue location"
          : "Map of the issue location")
      }
    />
  );
}

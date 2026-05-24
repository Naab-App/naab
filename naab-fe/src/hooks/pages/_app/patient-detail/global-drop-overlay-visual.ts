import { useMemo, useRef } from 'react';
import {
  GLOBAL_DROP_OVERLAY_DANGER_ORBS,
  GLOBAL_DROP_OVERLAY_MOUSE_PULL,
  GLOBAL_DROP_OVERLAY_PRIMARY_ORBS,
  buildGlobalDropOverlayOrbGradient,
  getGlobalDropOverlayOrbKey
} from '@/constants/pages/_app/patient-detail/global-drop-overlay-orbs';
import type { GlobalDropOverlayHook } from '@/hooks/pages/_app/patient-detail/global-drop-overlay';

const TRAIL_LERP_FACTOR = 0.08;

export interface GlobalDropOverlayOrbFrame {
  pullX: number;
  pullY: number;
  left: string;
  top: string;
  background: string;
}

export type GlobalDropOverlayVisualHook = ReturnType<
  typeof useGlobalDropOverlayVisual
>;

export function useGlobalDropOverlayVisual(
  globalDropOverlay: GlobalDropOverlayHook
) {
  const { isInvalidFileDrag, mousePos } = globalDropOverlay;
  const mx = mousePos.x;
  const my = mousePos.y;

  const trailRef = useRef({ x: 0.5, y: 0.5 });
  trailRef.current = {
    x: trailRef.current.x + (mx - trailRef.current.x) * TRAIL_LERP_FACTOR,
    y: trailRef.current.y + (my - trailRef.current.y) * TRAIL_LERP_FACTOR
  };
  const tx = trailRef.current.x;
  const ty = trailRef.current.y;

  const sceneOrbs = isInvalidFileDrag
    ? GLOBAL_DROP_OVERLAY_DANGER_ORBS
    : GLOBAL_DROP_OVERLAY_PRIMARY_ORBS;
  const accentVar = isInvalidFileDrag ? 'var(--error)' : 'var(--primary)';

  const orbFrames = useMemo(
    () =>
      sceneOrbs.map((orb) => {
        const dx = mx - orb.anchor.cx;
        const dy = my - orb.anchor.cy;
        const pull = GLOBAL_DROP_OVERLAY_MOUSE_PULL * orb.depth;

        return {
          pullX: dx * pull,
          pullY: dy * pull,
          left: `calc(${orb.anchor.cx * 100}% - ${orb.size} / 2)`,
          top: `calc(${orb.anchor.cy * 100}% - ${orb.size} / 2)`,
          background: buildGlobalDropOverlayOrbGradient(orb, mx, my)
        };
      }),
    [mx, my, sceneOrbs]
  );

  const spotlightBg = `radial-gradient(ellipse 50% 40% at ${mx * 100}% ${my * 100}%, color-mix(in srgb, ${accentVar} 10%, transparent), transparent)`;

  const trailBg = `radial-gradient(ellipse 60% 50% at ${tx * 100}% ${ty * 100}%, color-mix(in srgb, ${accentVar} 6%, transparent), transparent)`;

  const ambientBg = useMemo(() => {
    const cx = 40 + (mx - 0.5) * 20;
    const cy = 40 + (my - 0.5) * 20;

    return `radial-gradient(ellipse 90% 70% at ${cx}% ${cy}%, color-mix(in srgb, ${accentVar} 5%, transparent), transparent)`;
  }, [mx, my, accentVar]);

  const contentDx = (mx - 0.5) * -4;
  const contentDy = (my - 0.5) * -4;

  const centerIconVariant = globalDropOverlay.isStorageFull
    ? ('storage-full' as const)
    : isInvalidFileDrag
      ? ('invalid' as const)
      : ('upload' as const);

  return {
    sceneOrbs,
    orbFrames,
    spotlightBg,
    trailBg,
    ambientBg,
    contentDx,
    contentDy,
    accentVar,
    isInvalidFileDrag,
    centerIconVariant
  };
}

export function pairGlobalDropOverlayOrbs(
  sceneOrbs: OrbConfig[],
  orbFrames: GlobalDropOverlayOrbFrame[]
) {
  return sceneOrbs.map((orb, index) => ({
    orb,
    frame: orbFrames[index]
  }));
}

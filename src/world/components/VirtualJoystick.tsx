import { useRef, useState } from 'react';

export interface VirtualJoystickProps {
  onVectorChange: (x: number, y: number) => void;
  disabled?: boolean;
}

/**
 * Responsive touch & pointer Virtual Joystick (bottom-left) for natural 8-direction
 * exploration on tablets, touchscreens, or mouse drag without cluttering the viewport.
 */
export function VirtualJoystick({ onVectorChange, disabled = false }: VirtualJoystickProps) {
  const baseRef = useRef<HTMLDivElement | null>(null);
  const pointerIdRef = useRef<number | null>(null);
  const [knob, setKnob] = useState({ x: 0, y: 0 });
  const maxRadius = 34;

  const updateFromClient = (clientX: number, clientY: number) => {
    const el = baseRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const cx = rect.left + rect.width / 2;
    const cy = rect.top + rect.height / 2;
    const dx = clientX - cx;
    const dy = clientY - cy;
    const dist = Math.hypot(dx, dy);
    const clamped = Math.min(maxRadius, dist);
    const angle = Math.atan2(dy, dx);
    const kx = dist > 2 ? Math.cos(angle) * clamped : 0;
    const ky = dist > 2 ? Math.sin(angle) * clamped : 0;
    setKnob({ x: kx, y: ky });
    onVectorChange(kx / maxRadius, ky / maxRadius);
  };

  const reset = () => {
    pointerIdRef.current = null;
    setKnob({ x: 0, y: 0 });
    onVectorChange(0, 0);
  };

  if (disabled) return null;

  return (
    <div
      ref={baseRef}
      data-testid="world-virtual-joystick"
      aria-label="Cần điều khiển di chuyển 8 hướng"
      onPointerDown={(e) => {
        e.stopPropagation();
        pointerIdRef.current = e.pointerId;
        e.currentTarget.setPointerCapture(e.pointerId);
        updateFromClient(e.clientX, e.clientY);
      }}
      onPointerMove={(e) => {
        if (pointerIdRef.current !== e.pointerId) return;
        e.stopPropagation();
        updateFromClient(e.clientX, e.clientY);
      }}
      onPointerUp={(e) => {
        if (pointerIdRef.current !== e.pointerId) return;
        e.stopPropagation();
        reset();
      }}
      onPointerCancel={reset}
      className="relative flex h-24 w-24 touch-none items-center justify-center rounded-full border-2 border-[#D8C49B] bg-[#FFFDF6]/88 shadow-lg select-none"
    >
      <div className="pointer-events-none h-10 w-10 rounded-full border border-[#D8C49B]/70" />
      <div
        className="pointer-events-none absolute h-10 w-10 rounded-full border-2 border-[#FFFDF6] bg-[#195645] shadow-md transition-transform duration-75"
        style={{ transform: `translate3d(${knob.x}px, ${knob.y}px, 0)` }}
      />
    </div>
  );
}

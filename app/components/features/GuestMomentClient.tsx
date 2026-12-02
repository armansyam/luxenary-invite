"use client";

import DisposableCameraViewfinder, { DisposableCameraViewfinderProps } from "./DisposableCameraViewfinder";
import { memoriesPaletteStyle } from "@/lib/memoriesPalette";

export default function GuestMomentClient(props: DisposableCameraViewfinderProps) {
  return (
    <div className="contents" style={memoriesPaletteStyle(props.openingLayout)}>
      <DisposableCameraViewfinder {...props} />
    </div>
  );
}

"use client";

import DisposableCameraViewfinder, { DisposableCameraViewfinderProps } from "./DisposableCameraViewfinder";
import { memoriesPaletteStyle } from "@/lib/memoriesPalette";

export default function GuestMomentClient(props: DisposableCameraViewfinderProps) {
  return (
    <div className="contents" style={memoriesPaletteStyle(props.openingSpec.gallery)}>
      <DisposableCameraViewfinder {...props} />
    </div>
  );
}

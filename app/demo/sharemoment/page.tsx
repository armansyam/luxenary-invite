import { resolveCameraFilter, toClientPreset } from "@/lib/cameraFilters";
import DemoShareMomentClient from "./DemoShareMomentClient";

export const dynamic = "force-dynamic";

export default async function DemoShareMomentPage() {
  const filter = toClientPreset(await resolveCameraFilter(null));
  return <DemoShareMomentClient filter={filter} />;
}

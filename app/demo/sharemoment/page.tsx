import { resolveCameraFilter, toClientPreset } from "@/lib/cameraFilters";
import { resolveCardTemplate } from "@/lib/cardTemplates";
import DemoShareMomentClient from "./DemoShareMomentClient";

export const dynamic = "force-dynamic";

export default async function DemoShareMomentPage() {
  const filter = toClientPreset(await resolveCameraFilter(null));
  const openingSpec = (await resolveCardTemplate(null, "OPENING")).spec;
  return <DemoShareMomentClient filter={filter} openingSpec={openingSpec} />;
}

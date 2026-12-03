/**
 * Feed foto di dasbor Momen dikelompokkan per perangkat tamu, sama seperti kartu roll di galeri tamu.
 */
import { describe, it, expect } from "vitest";
import { groupPhotosByGuest } from "@/components/client/moments/GuestPhotoFeed";

const photo = (id: string, senderEmail: string, senderName: string, createdAt: string, message = "") => ({
  id, senderEmail, senderName, createdAt, message, mediaUrl: `/x/${id}.webp`,
});

describe("pengelompokan foto per tamu", () => {
  const photos = [
    photo("p4", "gst_b", "Budi", "2026-12-03T10:04:00Z"),
    photo("p3", "gst_a", "Andi", "2026-12-03T10:03:00Z", "pesan lama"),
    photo("p2", "gst_b", "Budi", "2026-12-03T10:02:00Z"),
    photo("p1", "gst_a", "Andi", "2026-12-03T10:01:00Z"),
  ];

  it("satu grup per token, urut menurut foto terbaru, foto di dalam grup tetap terbaru dulu", () => {
    const groups = groupPhotosByGuest(photos, {});
    expect(groups.map((g) => [g.key, g.photos.map((p) => p.id)])).toEqual([
      ["gst_b", ["p4", "p2"]],
      ["gst_a", ["p3", "p1"]],
    ]);
    expect(groups[0].latestAt).toBe("2026-12-03T10:04:00Z");
  });

  it("pesan dari tabel pesan diutamakan, lalu pesan lama di baris foto", () => {
    const groups = groupPhotosByGuest(photos, { gst_b: "Bahagia selalu" });
    expect(groups.find((g) => g.key === "gst_b")?.message).toBe("Bahagia selalu");
    expect(groups.find((g) => g.key === "gst_a")?.message).toBe("pesan lama");
  });
});

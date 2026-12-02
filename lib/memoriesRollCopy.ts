/**
 * Teks batas kamera tamu yang sama di rute unggah dan di kamera. `following` adalah sesi sesudah sesi berjalan
 * (memoriesFollowingSession di lib/domainUtils.ts); null pada sesi terakhir atau acara tanpa sesi.
 */
export interface FollowingMemoriesSession {
  name: string;
  opensAt: string;
}

export function guestRollEmptyMessage(sessionName: string | null, following: FollowingMemoriesSession | null, shotsQuota: number): string {
  if (sessionName && following) {
    return `Jatah foto Anda di sesi ${sessionName} sudah habis. Anda dapat ${shotsQuota} foto baru saat ${following.name} dibuka ${following.opensAt}.`;
  }
  return "Jatah foto Anda sudah habis. Terima kasih sudah ikut mengabadikan acara ini.";
}

export function sessionPhotosFullMessage(sessionName: string, following: FollowingMemoriesSession | null): string {
  return following
    ? `Foto untuk sesi ${sessionName} sudah penuh. Kamera dibuka lagi saat ${following.name}, ${following.opensAt}.`
    : `Foto untuk sesi ${sessionName} sudah penuh.`;
}

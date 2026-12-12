"""Posisi (kiri/tengah/kanan) dan perkiraan jarak (dekat/sedang/jauh) dari kotak deteksi."""
from dataclasses import dataclass

# Ambang awal (usulan). Dikalibrasi ulang lewat SP-01 dan pengujian lapangan.
NEAR_AREA_RATIO = 0.20   # luas kotak / luas frame >= 0.20 -> dekat (~1 m)
MID_AREA_RATIO = 0.05    # luas kotak / luas frame >= 0.05 -> sedang (~2-3 m)
MAX_RANGE_RATIO = 0.015  # batas bawah jangkauan (~5 m); di bawah ini > 5 m (diabaikan)


@dataclass(frozen=True)
class Box:
    x1: float
    y1: float
    x2: float
    y2: float


def posisi(box: Box, frame_w: int) -> str:
    """Bagi lebar frame menjadi tiga wilayah sama lebar berdasarkan titik tengah kotak."""
    cx = (box.x1 + box.x2) / 2 / frame_w
    if cx < 1 / 3:
        return "kiri"
    if cx < 2 / 3:
        return "tengah"
    return "kanan"


def jarak(box: Box, frame_w: int, frame_h: int,
          near: float = NEAR_AREA_RATIO, mid: float = MID_AREA_RATIO) -> str:
    """Perkiraan kasar dari proporsi luas kotak terhadap luas frame."""
    area = max(0.0, box.x2 - box.x1) * max(0.0, box.y2 - box.y1)
    ratio = area / (frame_w * frame_h)
    if ratio >= near:
        return "dekat"
    if ratio >= mid:
        return "sedang"
    return "jauh"


def perkiraan_meter(box: Box, frame_w: int, frame_h: int) -> float | None:
    """Perkiraan jarak kasar dalam meter (1-5 m) dari rasio luas kotak; None jika > 5 m."""
    if frame_w <= 0 or frame_h <= 0:
        return None
    area = max(0.0, box.x2 - box.x1) * max(0.0, box.y2 - box.y1)
    ratio = area / (frame_w * frame_h)
    if ratio < MAX_RANGE_RATIO:
        return None
    if ratio >= 0.35:
        return 0.5
    if ratio >= NEAR_AREA_RATIO:
        return 1.0
    if ratio >= 0.10:
        return 2.0
    if ratio >= MID_AREA_RATIO:
        return 3.0
    if ratio >= 0.025:
        return 4.0
    return 5.0

"""Posisi (kiri/tengah/kanan) dan perkiraan jarak (dekat/sedang/jauh) dari kotak deteksi."""
from dataclasses import dataclass

# Ambang awal (usulan). Dikalibrasi ulang lewat SP-01 dan pengujian lapangan.
NEAR_AREA_RATIO = 0.20   # luas kotak / luas frame >= 0.20 -> dekat
MID_AREA_RATIO = 0.05    # luas kotak / luas frame >= 0.05 -> sedang, selain itu jauh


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
    """Perkiraan kasar dari proporsi luas kotak terhadap luas frame (bukan meter)."""
    area = max(0.0, box.x2 - box.x1) * max(0.0, box.y2 - box.y1)
    ratio = area / (frame_w * frame_h)
    if ratio >= near:
        return "dekat"
    if ratio >= mid:
        return "sedang"
    return "jauh"

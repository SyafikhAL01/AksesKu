"""Penentuan objek berbahaya dan pengurutan prioritas."""
from collections.abc import Iterable

# Label COCO (bahasa Inggris, sesuai keluaran YOLO) yang dianggap kendaraan.
VEHICLES = {"bicycle", "car", "motorcycle", "bus", "truck", "train"}
# Benda meja/genggam kecil yang tidak perlu memicu peringatan "Awas"
SAFE_HANDHELD = {
    "cup", "bottle", "wine glass", "fork", "knife", "spoon", "bowl",
    "cell phone", "laptop", "mouse", "remote", "keyboard", "book",
    "clock", "vase", "scissors", "toothbrush",
}
JARAK_RANK = {"dekat": 0, "sedang": 1, "jauh": 2}


def is_danger(label: str, pos: str, dist: str) -> bool:
    """Bahaya bila: kendaraan pada jarak dekat/sedang, atau rintangan besar yang dekat di jalur depan."""
    if label in SAFE_HANDHELD:
        return False
    if label in VEHICLES and dist in ("dekat", "sedang"):
        return True
    return dist == "dekat" and pos == "tengah"


def urutkan(items: Iterable[dict]) -> list[dict]:
    """Bahaya lebih dulu, lalu yang lebih dekat, lalu keyakinan tertinggi."""
    return sorted(
        items,
        key=lambda i: (not i["danger"], JARAK_RANK[i["distance"]], -i["confidence"]),
    )

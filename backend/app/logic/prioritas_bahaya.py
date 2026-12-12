"""Penentuan objek berbahaya dan pengurutan prioritas."""
from collections.abc import Iterable

# Label COCO (bahasa Inggris, sesuai keluaran YOLO) yang dianggap kendaraan.
VEHICLES = {"bicycle", "car", "motorcycle", "bus", "truck", "train"}
JARAK_RANK = {"dekat": 0, "sedang": 1, "jauh": 2}


def is_danger(label: str, pos: str, dist: str) -> bool:
    """Bahaya bila: kendaraan pada jarak dekat/sedang, atau objek apa pun yang dekat di jalur depan (tengah)."""
    if label in VEHICLES and dist in ("dekat", "sedang"):
        return True
    return dist == "dekat" and pos == "tengah"


def urutkan(items: Iterable[dict]) -> list[dict]:
    """Bahaya lebih dulu, lalu yang lebih dekat, lalu keyakinan tertinggi."""
    return sorted(
        items,
        key=lambda i: (not i["danger"], JARAK_RANK[i["distance"]], -i["confidence"]),
    )

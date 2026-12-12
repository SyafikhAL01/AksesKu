"""Penyusunan kalimat bahasa Indonesia yang dibacakan."""

from .label_id import nama


def frasa(item: dict) -> str:
    base = f"{nama(item['label'])} di {item['position']}, {item['distance']}"
    meters = item.get("meters")
    if meters is not None:
        m_str = str(int(meters)) if float(meters).is_integer() else str(meters).replace(".", ",")
        return f"{base}, sekitar {m_str} meter"
    return base


def susun_kalimat(items: list[dict], max_items: int = 3) -> str:
    """items sudah terurut (bahaya dulu). Contoh: 'Awas, ada motor di kiri, dekat.'"""
    items = items[:max_items]
    if not items:
        return ""
    bahaya = [i for i in items if i["danger"]]
    biasa = [i for i in items if not i["danger"]]
    bagian = []
    if bahaya:
        bagian.append("Awas, ada " + "; ".join(frasa(i) for i in bahaya) + ".")
    if biasa:
        awalan = "Juga ada " if bahaya else "Ada "
        bagian.append(awalan + "; ".join(frasa(i) for i in biasa) + ".")
    return " ".join(bagian)


def pesan_gambar_kurang_jelas() -> str:
    return "Gambar kurang jelas."


def ringkas_sekitar(items: list[dict], max_items: int = 5) -> str:
    """Menyusun satu kalimat ringkasan objek sekitar sesuai permintaan (TN-11, tanpa API berbayar)."""
    if not items:
        return "Belum ada objek yang terlihat di depan kamera."
    pilihan = items[:max_items]
    bahaya = [i for i in pilihan if i.get("danger")]
    ringkasan = ", ".join(frasa(i) for i in pilihan)
    if bahaya:
        return f"Di sekitar Anda ada {len(pilihan)} objek utama, termasuk bahaya: {ringkasan}."
    return f"Di sekitar Anda terlihat {len(pilihan)} objek: {ringkasan}."

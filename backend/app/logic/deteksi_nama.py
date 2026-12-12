"""backend/app/logic/deteksi_nama.py -- Deteksi panggilan nama & kata kunci darurat (TR-06)."""
import re

DEFAULT_ALERT_KEYWORDS = ("awas", "darurat", "kebakaran", "bahaya", "tolong")


def _normalize_words(text: str) -> list[str]:
    cleaned = re.sub(r"[^\w\s]", " ", text.lower())
    return [w for w in cleaned.split() if w]


def is_user_called(
    text: str,
    display_name: str,
    keywords: tuple[str, ...] = DEFAULT_ALERT_KEYWORDS,
) -> bool:
    """True bila seluruh kata nama pengguna atau salah satu kata kunci peringatan muncul utuh."""
    words = set(_normalize_words(text))
    if not words:
        return False

    name_words = _normalize_words(display_name)
    if name_words and all(nw in words for nw in name_words):
        return True

    return any(kw.lower() in words for kw in keywords)

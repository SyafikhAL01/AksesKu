"""Filter pengulangan: objek yang sama tidak dibacakan lagi sampai posisi/jaraknya berubah
atau objek tersebut hilang lalu muncul kembali."""
import time
from collections.abc import Callable

ABSENT_S = 3.0  # objek dianggap "baru muncul" bila tidak terlihat selama >= 3 detik


class RepeatFilter:
    def __init__(self, absent_s: float = ABSENT_S, clock: Callable[[], float] = time.monotonic):
        self.absent_s = absent_s
        self.clock = clock
        # kunci (label, posisi) -> (jarak terakhir dibacakan, terakhir terlihat)
        self._state: dict[tuple[str, str], tuple[str, float]] = {}

    def apply(self, items: list[dict]) -> list[dict]:
        now = self.clock()
        out: list[dict] = []
        seen: set[tuple[str, str]] = set()
        for it in items:
            key = (it["label"], it["position"])
            seen.add(key)
            prev = self._state.get(key)
            if prev is None or prev[0] != it["distance"] or now - prev[1] >= self.absent_s:
                out.append(it)
            self._state[key] = (it["distance"], now)
        # buang entri yang sudah lama tidak terlihat
        for key in [k for k, (_, t) in self._state.items() if k not in seen and now - t >= self.absent_s]:
            del self._state[key]
        return out

    def reset(self) -> None:
        self._state.clear()

"""Pelacak pembicara sesi (TR-02, PRD 18.6) — fungsi murni tanpa dependensi model."""
import math


def cosine_similarity(a: list[float], b: list[float]) -> float:
    if len(a) != len(b) or not a:
        return 0.0
    dot = sum(x * y for x, y in zip(a, b, strict=True))
    na = math.sqrt(sum(x * x for x in a))
    nb = math.sqrt(sum(y * y for y in b))
    if na == 0.0 or nb == 0.0:
        return 0.0
    return dot / (na * nb)


class SessionSpeakerTracker:
    """Mengelompokkan embedding segmen suara menjadi nama terdaftar (TR-05) atau 'Pembicara n' (TR-02)."""

    def __init__(
        self,
        cluster_threshold: float = 0.65,
        match_threshold: float = 0.70,
        min_segment_s: float = 0.8,
        registered: list[tuple[str, str, list[float]]] | None = None,
    ) -> None:
        self.cluster_threshold = cluster_threshold
        self.match_threshold = match_threshold
        self.min_segment_s = min_segment_s
        # tiap item: (speaker_id, name, embedding)
        self._registered = registered or []
        # tiap klaster: {"label": "Pembicara n", "centroid": list[float], "count": int}
        self._clusters: list[dict] = []
        self._last_result: tuple[str, str | None] = ("Pembicara 1", None)
        self.last_similarity: float = 0.0

    def assign_with_id(self, embedding: list[float] | None, duration_s: float) -> tuple[str, str | None]:
        if duration_s < self.min_segment_s or not embedding:
            return self._last_result

        # 1. Cocokkan ke pembicara terdaftar (TR-05)
        best_reg: tuple[str, str] | None = None
        best_reg_sim = -1.0
        for sp_id, sp_name, sp_emb in self._registered:
            sim = cosine_similarity(embedding, sp_emb)
            if sim > best_reg_sim:
                best_reg_sim = sim
                best_reg = (sp_name, sp_id)
        if best_reg is not None and best_reg_sim >= self.match_threshold:
            self.last_similarity = best_reg_sim
            self._last_result = best_reg
            return self._last_result

        # 2. Cocokkan ke klaster sesi (TR-02)
        best_idx = -1
        best_sim = -1.0
        for idx, cl in enumerate(self._clusters):
            sim = cosine_similarity(embedding, cl["centroid"])
            if sim > best_sim:
                best_sim = sim
                best_idx = idx

        if best_idx >= 0 and best_sim >= self.cluster_threshold:
            cl = self._clusters[best_idx]
            n = cl["count"]
            cl["centroid"] = [
                (c * n + e) / (n + 1) for c, e in zip(cl["centroid"], embedding, strict=True)
            ]
            cl["count"] = n + 1
            self.last_similarity = best_sim
            self._last_result = (cl["label"], None)
            return self._last_result

        label = f"Pembicara {len(self._clusters) + 1}"
        self._clusters.append({"label": label, "centroid": list(embedding), "count": 1})
        self.last_similarity = max(best_reg_sim, best_sim, 0.0)
        self._last_result = (label, None)
        return self._last_result

    def assign(self, embedding: list[float] | None, duration_s: float) -> str:
        return self.assign_with_id(embedding, duration_s)[0]

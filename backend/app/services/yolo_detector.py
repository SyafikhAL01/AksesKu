"""backend/app/services/yolo_detector.py -- import berat dilakukan lazy agar CI tanpa model tetap jalan."""
from typing import Any

from app.core.config import settings

_model: Any = None
_money_model: Any = None


def load() -> None:
    global _model, _money_model
    from ultralytics import YOLO

    # TN-19: gunakan bobot lokal khusus bila YOLO_WEIGHTS diisi, selain itu yolov8n.pt baku
    _model = YOLO(settings.yolo_weights or "yolov8n.pt")
    # TN-18: muat model uang kertas Rupiah bila YOLO_MONEY_WEIGHTS tersedia
    if settings.yolo_money_weights:
        _money_model = YOLO(settings.yolo_money_weights)


def is_ready() -> bool:
    return _model is not None


def is_money_ready() -> bool:
    return _money_model is not None


def detect_money(jpeg_bytes: bytes, min_conf: float = 0.7) -> str:
    """Mengenali nominal uang kertas Rupiah (TN-18) bila bobot model sudah dilatih."""
    import cv2
    import numpy as np

    if _money_model is None:
        return "Model uang kertas belum tersedia."
    img = cv2.imdecode(np.frombuffer(jpeg_bytes, np.uint8), cv2.IMREAD_COLOR)
    if img is None:
        return "Tidak yakin, arahkan kamera lebih dekat."
    result = _money_model.predict(img, conf=min_conf, verbose=False)[0]
    if not result.boxes:
        return "Tidak yakin, arahkan kamera lebih dekat."
    best = max(result.boxes, key=lambda b: float(b.conf))
    label = result.names[int(best.cls)]
    return f"Terdeteksi uang {label} rupiah. Sistem tidak menjamin keaslian uang."


def detect(jpeg_bytes: bytes, conf: float = 0.25) -> list[dict]:
    """Mengembalikan [{label, confidence, box: (x1, y1, x2, y2)}]; label berbahasa Inggris (nama kelas COCO)."""
    import cv2
    import numpy as np

    if _model is None:
        return []
    img = cv2.imdecode(np.frombuffer(jpeg_bytes, np.uint8), cv2.IMREAD_COLOR)
    if img is None:
        return []
    result = _model.predict(img, conf=conf, verbose=False)[0]
    names = result.names
    return [
        {"label": names[int(b.cls)], "confidence": float(b.conf), "box": tuple(float(v) for v in b.xyxy[0])}
        for b in result.boxes
    ]

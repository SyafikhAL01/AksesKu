"""backend/app/services/yolo_detector.py -- import berat dilakukan lazy agar CI tanpa model tetap jalan."""
from typing import Any

_model: Any = None


def load() -> None:
    global _model
    from ultralytics import YOLO

    _model = YOLO("yolov8n.pt")


def is_ready() -> bool:
    return _model is not None


def detect(jpeg_bytes: bytes, conf: float = 0.5) -> list[dict]:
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

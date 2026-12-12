"""Peta label COCO (keluaran YOLO, bahasa Inggris) ke nama bahasa Indonesia untuk dibacakan."""

LABEL_ID = {
    "person": "orang", "bicycle": "sepeda", "car": "mobil", "motorcycle": "motor",
    "airplane": "pesawat", "bus": "bus", "train": "kereta", "truck": "truk", "boat": "perahu",
    "traffic light": "lampu lalu lintas", "fire hydrant": "hidran", "stop sign": "rambu berhenti",
    "parking meter": "meteran parkir", "bench": "bangku", "bird": "burung", "cat": "kucing",
    "dog": "anjing", "horse": "kuda", "sheep": "domba", "cow": "sapi", "elephant": "gajah",
    "bear": "beruang", "zebra": "zebra", "giraffe": "jerapah", "backpack": "ransel",
    "umbrella": "payung", "handbag": "tas tangan", "tie": "dasi", "suitcase": "koper",
    "frisbee": "cakram lempar", "skis": "ski", "snowboard": "papan seluncur salju",
    "sports ball": "bola", "kite": "layang-layang", "baseball bat": "pemukul bisbol",
    "baseball glove": "sarung tangan bisbol", "skateboard": "papan seluncur",
    "surfboard": "papan selancar", "tennis racket": "raket tenis", "bottle": "botol",
    "wine glass": "gelas anggur", "cup": "cangkir", "fork": "garpu", "knife": "pisau",
    "spoon": "sendok", "bowl": "mangkuk", "banana": "pisang", "apple": "apel",
    "sandwich": "roti lapis", "orange": "jeruk", "broccoli": "brokoli", "carrot": "wortel",
    "hot dog": "hot dog", "pizza": "pizza", "donut": "donat", "cake": "kue", "chair": "kursi",
    "couch": "sofa", "potted plant": "tanaman pot", "bed": "tempat tidur",
    "dining table": "meja makan", "toilet": "toilet", "tv": "televisi", "laptop": "laptop",
    "mouse": "tetikus", "remote": "remot", "keyboard": "papan ketik", "cell phone": "ponsel",
    "microwave": "microwave", "oven": "oven", "toaster": "pemanggang roti", "sink": "wastafel",
    "refrigerator": "kulkas", "book": "buku", "clock": "jam", "vase": "vas",
    "scissors": "gunting", "teddy bear": "boneka beruang", "hair drier": "pengering rambut",
    "toothbrush": "sikat gigi",
}

# Sinonim ucapan pengguna untuk pencarian objek (TN-09): kata Indonesia -> label COCO.
SINONIM = {
    "hp": "cell phone", "handphone": "cell phone", "telepon": "cell phone",
    "tv": "tv", "tipi": "tv", "motor": "motorcycle", "sepeda motor": "motorcycle",
    "pintu": None, "tangga": None,  # None = tidak ada di COCO; disampaikan "tidak dapat dicari"
}

# Kebalikan peta utama: nama Indonesia -> label COCO.
ID_KE_LABEL = {v: k for k, v in LABEL_ID.items()}
ID_KE_LABEL.update({k: v for k, v in SINONIM.items()})


def nama(label: str) -> str:
    """Nama Indonesia; label yang tidak ada dibacakan apa adanya."""
    return LABEL_ID.get(label, label)

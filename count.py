"""Build a SmartFlow starting snapshot from four approach-specific images or videos."""
import argparse
import json
from pathlib import Path

LANES = ("north", "east", "south", "west")
VEHICLES = {"car", "motorcycle", "bus", "truck"}


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    for lane in LANES:
        parser.add_argument("--" + lane, type=Path, required=True)
    parser.add_argument("--second", type=float, default=0, help="Video sample time in seconds")
    parser.add_argument("--weights", default="yolo11n.pt", help="COCO YOLO weights or local path")
    parser.add_argument("--out", type=Path, default=Path("vision-output"))
    args = parser.parse_args()
    if args.second < 0:
        parser.error("--second must be nonnegative")
    for lane in LANES:
        if not getattr(args, lane).is_file():
            parser.error(f"Missing {lane} input: {getattr(args, lane)}")

    import cv2
    from ultralytics import YOLO
    model = YOLO(args.weights)
    output = {"source": "detected snapshot", "counts": {}}
    annotated = {}
    for lane in LANES:
        path = str(getattr(args, lane))
        frame = cv2.imread(path)
        if frame is None:
            capture = cv2.VideoCapture(path)
            try:
                capture.set(cv2.CAP_PROP_POS_MSEC, args.second * 1000)
                ok, frame = capture.read()
                if not ok:
                    parser.error(f"Cannot read {lane} frame at {args.second}s")
            finally:
                capture.release()
        result = model.predict(frame, conf=0.35, verbose=False)[0]
        count = 0
        for box in result.boxes:
            label = result.names[int(box.cls.item())]
            if label in VEHICLES:
                count += 1
                x1, y1, x2, y2 = map(int, box.xyxy[0].tolist())
                cv2.rectangle(frame, (x1, y1), (x2, y2), (109, 240, 139), 2)
                cv2.putText(frame, label, (x1, max(15, y1-3)), cv2.FONT_HERSHEY_SIMPLEX,
                            0.55, (109, 240, 139), 2)
        if count > 500:
            parser.error(f"{lane} count exceeds dashboard capacity (500)")
        output["counts"][lane] = count
        annotated[lane] = frame
    args.out.mkdir(parents=True, exist_ok=True)
    for lane, frame in annotated.items():
        if not cv2.imwrite(str(args.out / f"{lane}.jpg"), frame):
            raise OSError(f"Cannot save {lane} preview")
    path = args.out / "snapshot.json"
    path.write_text(json.dumps(output, indent=2), encoding="utf-8")
    print(f"Import {path} in the SmartFlow camera lab.")


if __name__ == "__main__":
    main()

# SmartFlow
A working traffic-management exhibit for the Transport & Mobility track. At a simulated Dwarka intersection, compare a demand-responsive signal controller with a fixed timer and send an ambulance down any approach.

![Ambulance priority concept film still](assets/priority.jpg)

## Run on Windows
Extract the complete ZIP. Open the SmartFlow folder and double-click **index.html**. Keep the JavaScript, stylesheet and assets beside it. The simulation works offline. On a phone, use the hosted GitHub Pages version.

## Present it in 90 seconds
1. Open **Morning** and point to the north queue. Every approach shows its signal, queue length and oldest wait.
2. Set **East** for the ambulance. Click **Restart run**, then immediately **Dispatch ambulance**. Watch north change to amber, then all approaches turn red, then east gets green. An ambulance occupies one service slot. The last ambulance wait appears for each controller when it passes.
3. Select **12×** and scroll to **Analytics**. Read the vehicle-seconds of waiting and vehicles served at the same simulation time. Pause and export the run as JSON. A lower waiting total wins that particular comparison. Results vary with the selected demand and time horizon.
4. Play the original ambulance concept video. In Camera lab import **examples/snapshot.json** to demonstrate an east-heavy starting queue. Changing arrival pattern restores its default initial queues.

## What drives the dashboard
Each simulated second creates the same per-lane arrivals for both controllers using seed 2026. The adaptive scheduler ranks non-empty lanes by queue length + 0.55 × oldest wait in seconds. Its green lasts queue length + 3 seconds, clamped to 5–24 seconds. The fixed controller rotates north, east, south, west with 15-second greens. Both spend three seconds on amber and two on all-red. Each serves at most one vehicle per green second.

Dispatch inserts the same ambulance into both models. Adaptive control can shorten its current green and prioritizes the requested approach at the next selection. The fixed timer continues its rotation. A new dispatch is enabled once both have cleared the previous request. The display counts regular vehicles in the queue. Accumulated waiting includes a waiting ambulance. Cars served excludes ambulances. The map draws a capped number of queue icons to fit the screen. The register shows the full count. Numbers represent simulated demand and time. Real commute savings, detection accuracy and air quality require field measurements.

## Optional computer vision
Use four photos or video clips, one looking at the incoming queue of each approach. Crop them to the queue area first. Each vehicle should appear in only one view. The supplied concept film is an illustration of priority handling.

On Windows with Python 3.11, from this folder:
```powershell
py -3.11 -m venv .venv
.\.venv\Scripts\python -m pip install -r vision/requirements.txt
.\.venv\Scripts\python vision/count.py --north north.jpg --east east.jpg --south south.jpg --west west.jpg
```
For video inputs add `--second 2` to sample two seconds in. First use needs internet to install dependencies and download YOLO11n COCO weights. For later offline inference pass a downloaded local model with `--weights path/to/yolo11n.pt`. Review the four labelled JPEGs in **vision-output**, then import **vision-output/snapshot.json**. Car, bus, truck and motorcycle detections seed both simulations. These are visible-vehicle counts, used as a proxy for queued traffic. Arrivals after import are simulated. Ambulance priority is an operator action. The default COCO model has no ambulance class.

## Put it on GitHub
1. Create your new repository, for example **SmartFlow**.
2. Choose **Add file → Upload files** (for an empty repo choose **uploading an existing file**). Drag the extracted **contents** of SmartFlow into the uploader, including assets, examples, tests and vision. Keep index.html at the repository root.
3. Commit. To host the app, open **Settings → Pages**, choose **Deploy from a branch**, then select **main** and **/(root)** and save. Open the URL shown when deployment finishes.
4. For future changes, upload the updated files at the same paths and commit again.

## Verification
Run `node tests/engine.test.js` to exercise vehicle conservation, green/amber/clearance transitions and emergency priority. The demonstration runs entirely in the browser. Python is only needed for new camera snapshots.

## Project scope
The package includes the simulator, decision log, paired evaluation, report export, camera snapshot importer, optional detector and team concept footage. The original proposals also describe municipal CCTV, verified dispatch feeds, cloud storage, TinyFish and physical controllers. Those are future integrations requiring data access, hardware and separate validation. This software has no connection to public traffic signals.

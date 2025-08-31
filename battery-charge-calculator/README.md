# Battery Charge Time Calculator

Bootstrap-based web app to estimate battery charge time for multiple chemistries.

## Features

- Select chemistry: Li-ion, LiPo, LiFePO4, LTO, NiMH, NiCd, Lead-acid, Li-ion HV
- Capacity in mAh/Ah/Wh (with voltage conversion when using Wh)
- SOC range: start% to target%
- Charger input by current (A) or power (W)
- Overhead factor (inefficiency/taper) auto-filled per chemistry and editable
- Results show total time, hours/minutes, C-rate, and advisories

## Run Locally

Open `index.html` directly in a browser, or serve the directory:

```bash
cd /workspace/battery-charge-calculator && python3 -m http.server 8080
```

Then open `http://localhost:8080` in your browser.

## Notes

- Estimates only. Always follow battery and charger specifications.
- Overhead factor defaults (rough):
  - Li-ion/LiPo: ×1.20
  - LiFePO4: ×1.15
  - LTO: ×1.10
  - NiMH/NiCd: ×1.40
  - Lead-acid: ×1.25
  - Li-ion HV: ×1.25


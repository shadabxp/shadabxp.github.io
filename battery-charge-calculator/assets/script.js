'use strict';

// Chemistry presets: overhead factor (~efficiency/taper), and guidance
const CHEMISTRY_PRESETS = {
  'li-ion': {
    name: 'Li-ion (NMC/NCA)',
    overheadFactor: 1.20, // CC/CV taper
    recommendedCRate: 0.5,
    maxCRate: 1.0,
    guidance: 'Typical charge at 0.5C; up to 1C if permitted. CC/CV with taper near end.'
  },
  'lipo': {
    name: 'LiPo',
    overheadFactor: 1.20,
    recommendedCRate: 0.5,
    maxCRate: 1.0,
    guidance: 'Similar to Li-ion. Monitor temperature and cell balance.'
  },
  'lifepo4': {
    name: 'LiFePO4',
    overheadFactor: 1.15,
    recommendedCRate: 0.5,
    maxCRate: 1.0,
    guidance: 'Robust chemistry. 0.5–1C typical. Observe BMS/charger limits.'
  },
  'lto': {
    name: 'Lithium Titanate (LTO)',
    overheadFactor: 1.10,
    recommendedCRate: 1.0,
    maxCRate: 3.0,
    guidance: 'Very fast charge capable. Follow cell vendor specs closely.'
  },
  'nimh': {
    name: 'NiMH',
    overheadFactor: 1.40, // heat and end-of-charge inefficiency
    recommendedCRate: 0.2,
    maxCRate: 0.5,
    guidance: 'Use -ΔV or temperature detection. 0.1–0.5C typical. Inefficiency ~1.4×.'
  },
  'nicd': {
    name: 'NiCd',
    overheadFactor: 1.40,
    recommendedCRate: 0.2,
    maxCRate: 1.0,
    guidance: '0.2–1C possible depending on cell. Ventilation recommended.'
  },
  'pb': {
    name: 'Lead-acid (SLA/AGM/GEL)',
    overheadFactor: 1.25,
    recommendedCRate: 0.1,
    maxCRate: 0.3,
    guidance: '0.1–0.3C typical. Absorption/float stages add time (overhead).'
  },
  'lihv': {
    name: 'Li-ion HV (4.35V)',
    overheadFactor: 1.25,
    recommendedCRate: 0.5,
    maxCRate: 1.0,
    guidance: 'Higher voltage variant. Treat similar to Li-ion; taper more pronounced.'
  }
};

function formatHours(hours) {
  if (!isFinite(hours) || hours < 0) return '—';
  return hours.toFixed(2) + ' h';
}

function formatHoursMinutes(hours) {
  if (!isFinite(hours) || hours < 0) return '—';
  const totalMinutes = Math.round(hours * 60);
  const h = Math.floor(totalMinutes / 60);
  const m = totalMinutes % 60;
  return `${h}h ${m}m`;
}

function setInvalid(el, isInvalid, msg) {
  if (isInvalid) {
    el.classList.add('is-invalid');
    if (el.nextElementSibling && el.nextElementSibling.classList.contains('invalid-feedback')) {
      el.nextElementSibling.textContent = msg || 'Invalid value';
    } else if (msg) {
      const fb = document.createElement('div');
      fb.className = 'invalid-feedback';
      fb.textContent = msg;
      el.insertAdjacentElement('afterend', fb);
    }
  } else {
    el.classList.remove('is-invalid');
  }
}

function $(id) {
  return document.getElementById(id);
}

function updateVoltageVisibility() {
  const unit = $('capacityUnit').value;
  const show = unit === 'Wh' || (Number($('chargePower').value) > 0);
  $('nominalVoltageGroup').style.display = show ? '' : 'none';
}

function autoSetOverhead() {
  const chem = $('chemistry').value;
  const preset = CHEMISTRY_PRESETS[chem];
  if (preset) {
    $('efficiency').value = preset.overheadFactor.toFixed(2);
    const guide = `
      <div><strong>${preset.name}</strong></div>
      <ul class="mb-1">
        <li>Recommended charge rate: ~${preset.recommendedCRate}C</li>
        <li>Max typical charge rate: ${preset.maxCRate}C</li>
        <li>Overhead factor: ×${preset.overheadFactor.toFixed(2)}</li>
      </ul>
      <div>${preset.guidance}</div>
    `;
    $('guidance').innerHTML = guide;
  }
}

function compute() {
  // Clear previous invalids
  ['capacity','socStart','socEnd','chargeCurrent','chargePower','nominalVoltage','efficiency'].forEach(id => setInvalid($(id), false));

  const chemistry = $('chemistry').value;
  const preset = CHEMISTRY_PRESETS[chemistry];

  const capacity = Number($('capacity').value);
  const capacityUnit = $('capacityUnit').value;
  const socStart = Number($('socStart').value);
  const socEnd = Number($('socEnd').value);
  const chargeCurrent = Number($('chargeCurrent').value);
  const chargePower = Number($('chargePower').value);
  const nominalVoltage = Number($('nominalVoltage').value);
  const overhead = Number($('efficiency').value);

  let hasError = false;
  if (!(capacity > 0)) { setInvalid($('capacity'), true, 'Enter capacity'); hasError = true; }
  if (!(overhead >= 1)) { setInvalid($('efficiency'), true, 'Must be ≥ 1'); hasError = true; }
  if (!(socStart >= 0 && socStart <= 99)) { setInvalid($('socStart'), true, '0–99'); hasError = true; }
  if (!(socEnd > 0 && socEnd <= 100 && socEnd > socStart)) { setInvalid($('socEnd'), true, 'Must be 1–100 and > start'); hasError = true; }

  // Determine effective current
  let effectiveCurrentA = 0;
  if (chargeCurrent > 0) {
    effectiveCurrentA = chargeCurrent;
  } else if (chargePower > 0) {
    if (!(nominalVoltage > 0)) { setInvalid($('nominalVoltage'), true, 'Voltage required with power'); hasError = true; }
    effectiveCurrentA = nominalVoltage > 0 ? (chargePower / nominalVoltage) : 0;
  } else {
    setInvalid($('chargeCurrent'), true, 'Provide current or power');
    setInvalid($('chargePower'), true, 'Provide current or power');
    hasError = true;
  }

  // Convert capacity to Ah
  let capacityAh = 0;
  if (capacityUnit === 'Ah') capacityAh = capacity;
  if (capacityUnit === 'mAh') capacityAh = capacity / 1000;
  if (capacityUnit === 'Wh') {
    if (!(nominalVoltage > 0)) { setInvalid($('nominalVoltage'), true, 'Voltage required with Wh'); hasError = true; }
    capacityAh = nominalVoltage > 0 ? (capacity / nominalVoltage) : 0;
  }

  if (hasError) return null;

  const deltaSOC = (socEnd - socStart) / 100; // 0..1
  const idealCCTimeH = (capacityAh * deltaSOC) / effectiveCurrentA; // hours
  const totalTimeH = idealCCTimeH * overhead;
  const overheadTimeH = totalTimeH - idealCCTimeH;
  const cRate = capacityAh > 0 ? (effectiveCurrentA / capacityAh) : 0;

  // Advisory strings
  let advisory = '';
  if (preset) {
    if (cRate > preset.maxCRate + 1e-9) {
      advisory += `<div class="text-danger">Warning: Charge rate ${cRate.toFixed(2)}C exceeds max ${preset.maxCRate}C for ${preset.name}.</div>`;
    } else if (cRate > preset.recommendedCRate + 1e-9) {
      advisory += `<div class="text-warning">Note: Charge rate ${cRate.toFixed(2)}C above recommended ~${preset.recommendedCRate}C.</div>`;
    } else {
      advisory += `<div class="text-success">Charge rate ${cRate.toFixed(2)}C is within typical range.</div>`;
    }
  }
  if (capacityUnit === 'Wh' && !(nominalVoltage > 0)) {
    advisory += '<div class="text-danger">Nominal voltage required to convert Wh to Ah.</div>';
  }

  return {
    idealCCTimeH,
    totalTimeH,
    overheadTimeH,
    cRate,
    advisory
  };
}

function renderResult(result) {
  if (!result) return;
  $('resultEmpty').style.display = 'none';
  $('result').style.display = '';
  $('totalTimeH').textContent = result.totalTimeH.toFixed(2);
  $('totalTimeHM').textContent = formatHoursMinutes(result.totalTimeH);
  $('ccTime').textContent = formatHours(result.idealCCTimeH);
  $('overheadTime').textContent = formatHours(result.overheadTimeH);
  $('crate').textContent = result.cRate.toFixed(2);
  $('advisory').innerHTML = result.advisory;
}

function resetForm() {
  $('calc-form').reset();
  autoSetOverhead();
  $('nominalVoltageGroup').style.display = 'none';
  $('result').style.display = 'none';
  $('resultEmpty').style.display = '';
  $('guidance').textContent = 'Select a chemistry to see typical C-rates and notes.';
}

window.addEventListener('DOMContentLoaded', () => {
  autoSetOverhead();
  updateVoltageVisibility();

  $('chemistry').addEventListener('change', autoSetOverhead);
  $('capacityUnit').addEventListener('change', updateVoltageVisibility);
  $('chargePower').addEventListener('input', updateVoltageVisibility);

  $('resetBtn').addEventListener('click', resetForm);

  $('calc-form').addEventListener('submit', (e) => {
    e.preventDefault();
    const res = compute();
    if (res) renderResult(res);
  });
});


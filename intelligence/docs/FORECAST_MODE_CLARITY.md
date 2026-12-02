# Forecast mode clarity and daily weather

Local build `20261202.16` on `feature/forecast-mode-clarity`, based on verified build `20261202.14` at `d7867e1`.

## Display modes

The selector retains the value `auto` for SnowRadar — میانگین چندمدلی and `0` for Open-Meteo — Best Match. The original handler reads and writes the same preferences. The daily availability count uses the original dayModelCount: an independent source qualifies if it has at least one finite temperature that day, including eligible cached data. A particular variable and timestamp can have fewer contributing sources. Best Match cards show provider attribution. Individual-model selection and the detailed availability and comparison displays remain available.

## Deterministic daily presentation rules

These are display conventions, independent of forecast generation, ski suitability and hazard thresholds.

1. Read the selected forecast’s nine local hourly slots from 08:00 through 16:00 inclusive. Each timestamp counts once. The thirds are 08–10, 11–13 and 14–16. At least six hours with a valid cloud fraction (expressed as percent) or recognized weather code must cover all three thirds. Otherwise show «اطلاعات ناکافی». Nighttime data cannot fill a daytime gap.
2. Use hourly cloud cover when present and within 0–100%. Otherwise the four clear-to-overcast codes (0–3) supply presentation proxies of 0, 25, 50 and 100%. Other codes supply a weather category but no cloud-cover estimate. For sky descriptions, require cloud estimates for at least half the condition-bearing hours. Use their median, averaging the two middle entries for an even count. The five cloud bands end at 10%, 35%, 65%, 85% and 100%. They map to آفتابی، عمدتاً آفتابی، نیمه‌ابری، عمدتاً ابری، ابری.
3. Count a snow hour for a snow code (71, 73, 75, 77, 85, 86) or snowfall of at least 0.1 cm. A trace below that threshold alone does not count. A snow-day description requires at least five snow hours, distributed across all three thirds or lasting at least six hourly slots in total, plus an hourly amount of at least 0.5 cm or code 73, 75 or 86. Seven light-snow hours across all thirds can receive «برف خفیف».
4. Apply dominant categories in order: thunderstorm codes in a strict majority of usable condition hours; qualifying snow-day evidence; rain/drizzle codes in a strict majority; fog codes in a strict majority; prolonged light snow. If cloud evidence is inadequate, five snow hours across at least two thirds can still yield a light-snow label; otherwise the description is unknown. With sufficient cloud evidence, shorter snow signals use a scattered-snow description, cloudy at median cover of 65% or more and partly cloudy below it.
5. For a known description, mark «دادهٔ ناقص» when fewer than nine slots have sky evidence or fewer than nine have precipitation evidence (a recognized code or a valid nonnegative snowfall amount). No measurements are imputed into the forecast. Daily cards, overview and the compact daily table use the same presentation result. Scattered snow retains the cloudy or partly cloudy sky with a flurry accent. The page preserves its time-of-day phase; the hourly timeline still renders its own forecast codes.

## Intelligence verification

The collector stores Best Match under `best_match` and the SnowRadar ensemble under `snowradar_baseline`. The existing analyzer scores the latter in the baseline metrics and Best Match separately in model statistics where an eligible verified observation is available. The member ranking can have a different sample from the baseline metrics. Best Match is excluded from independent-model training. The regression supplied different synthetic temperatures and verified separate MAEs of 1 °C and 7 °C against the same fixture observation, with ranking withheld. These synthetic values demonstrate separation only. No production accuracy comparison was performed.

## Validation

- All 68 Node regression tests passed. Coverage includes the new weather-description rules, partial and missing data, mode names and attribution, existing numerical forecasts, immutable legacy scripts, historical visibility replay, offline startup, service worker integrity, and reload guards.
- Headless Windows Edge passed at 320, 375, 390, 430 and 1000 CSS pixels with two-day fixtures. The browser test checked new-user default, saved Best Match identifier, source labels, daily description, background state, original hourly icon, and switching to an individual model. Seven fixture requests per load matched the reference, with zero extra requests on mode changes. No horizontal page overflow was observed. The earlier visibility integration browser suite also passed.
- The HTML, worker integrity marker, version manifest and recovery link were synchronized by the existing release tool. HTML SHA-256: `578574fbf4593e2e0d5b5feb3b5a1c0c5ceeae3b30b4658adc642769bc49b832`.
- Physical iPhone Safari, Android devices, a live hosted update, and meteorological field validation of the descriptive cutoffs were not tested.

### Reproduce from the repository root

```sh
node --test intelligence/tests/*.test.mjs
node intelligence/tests/render-smart-edge.mjs
node intelligence/tests/render-final-edge.mjs
```

The browser runners use the installed Windows Edge and historical Git revisions as references.

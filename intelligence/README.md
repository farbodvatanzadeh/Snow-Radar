# SnowRadar Intelligence 1.1

Separate experimental collection, verification, calibration and mountain visibility risk system. The production
forecast engine remains unchanged, and the dashboard toggle is off by default.

Run with Node.js 24; no npm dependencies:

```text
node --test intelligence/tests/*.test.mjs
node intelligence/cli.mjs collect
node intelligence/cli.mjs analyze
```

`collect` makes real provider requests. Tests use synthetic data. Never mix them.

- [Deployment and recovery](docs/DEPLOYMENT.txt)
- [Architecture and scientific gates](docs/SCIENCE_AND_ARCHITECTURE.txt)
- [Source availability](docs/DATA_SOURCES.txt)
- [Cost and storage](docs/COST_AND_STORAGE.txt)
- [Validation and limitations](docs/VALIDATION.txt)
- [Test output](docs/TEST_RESULTS.txt)

The feature branch is local and unpublished. Workflows require opt-in repository
variables after owner approval. No real forecast-accuracy improvement is claimed
without verified observations and independent validation.

SnowRadar — Created by Farbod Vatanzadeh.

Visibility 1.1: [implementation/deployment](docs/VISIBILITY_1.1_GUIDE.txt), [verified incident investigation](docs/VISIBILITY_INCIDENT_2026-12-01.txt), and [validation](docs/VALIDATION_1.1.txt).

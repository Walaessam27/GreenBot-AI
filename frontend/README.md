# GreenBot AI frontend

Run these commands from `frontend`.

```sh
npm ci
npm run dev
```

Use `npm run build` for the production build and `npm run lint` for lint checks.

## Data and API integration

The initial dashboard uses the reported training run in `src/data/reportedTraining.ts`. Test accuracy is pending and epoch history is unavailable. Shuffling is enabled in the existing Perceptron training loop.

Once the FastAPI routes are available, set `VITE_API_BASE_URL` in `.env.local` to the API base URL and restart Vite. The Axios service expects JSON and uses the types in `src/types/perceptron.ts`.

| Proposed endpoint | Request | Response |
| --- | --- | --- |
| `POST /perceptron/train` | `TrainingSettings` | `TrainingMetrics` |
| `POST /perceptron/predict` | `PlantBed` | `Prediction` with label `1` or `-1` |

Send accuracy values as percentages (98.625 for 98.625%). Use `null` for pending test accuracy or unavailable epoch history. The API must allow requests from the frontend origin if the two services are hosted on different origins.

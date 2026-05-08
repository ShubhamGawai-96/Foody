import 'dotenv/config';
import express from 'express';
import helmet from 'helmet';
import rateLimit from 'express-rate-limit';

import { router as linksRouter } from './routes';
import { authRouter } from './routes/auth';
import { recipesRouter } from './routes/recipes';
import { usersRouter } from './routes/users';

const app = express();

app.use(helmet());
app.use(express.json({ limit: '256kb' }));
app.set('trust proxy', 1);

app.use(
  rateLimit({
    windowMs: 60_000,
    max: Number(process.env.RATE_LIMIT_PER_MIN ?? 60),
    standardHeaders: true,
    legacyHeaders: false,
  }),
);

app.use('/api/v1', linksRouter);
app.use('/api/v1', authRouter);
app.use('/api/v1', recipesRouter);
app.use('/api/v1', usersRouter);

app.use(
  (
    err: Error,
    _req: express.Request,
    res: express.Response,
    _next: express.NextFunction,
  ) => {
    console.error(err);
    if (err.name === 'ZodError') {
      return res.status(400).json({ error: 'invalid_request', details: err.message });
    }
    res.status(500).json({ error: 'internal_error' });
  },
);

const port = Number(process.env.PORT ?? 3000);
app.listen(port, () => console.log(`API listening on :${port}`));

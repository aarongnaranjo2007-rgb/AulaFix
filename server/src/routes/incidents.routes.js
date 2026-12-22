import { Router } from 'express';
import { requireAuth, requireRole } from '../middlewares/auth.middleware.js';
import {
  createIncident,
  getIncident,
  getIncidentOptions,
  getMaintenanceInbox,
  getMyIncidents,
} from '../controllers/incidents.controller.js';

const router = Router();

router.get('/options', requireAuth, getIncidentOptions);
router.get('/mine', requireAuth, getMyIncidents);
router.post(
  '/',
  requireAuth,
  requireRole('STUDENT', 'TEACHER', 'MAINTENANCE', 'ADMIN'),
  createIncident,
);
router.get(
  '/maintenance',
  requireAuth,
  requireRole('MAINTENANCE', 'ADMIN'),
  getMaintenanceInbox,
);
router.get('/:id', requireAuth, getIncident);

export default router;

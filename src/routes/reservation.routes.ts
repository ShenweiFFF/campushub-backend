import { Router } from "express";
import { postSession } from "../controllers/session.controller";
import {
  getUserReservations,
  patchCancelReservation,
  patchConfirmReservation,
  postReservation,
} from "../controllers/reservation.controller";
import { requireAuth, requireReservationOwner } from "../middleware/auth";

const reservationRouter: Router = Router();

reservationRouter.post("/session", postSession);
reservationRouter.post("/reservations", requireAuth, postReservation);
reservationRouter.get("/reservations/user/:userId", requireAuth, getUserReservations);
reservationRouter.patch("/reservations/:id/cancel", requireReservationOwner, patchCancelReservation);
reservationRouter.patch("/reservations/:id/confirm", requireReservationOwner, patchConfirmReservation);

export default reservationRouter;

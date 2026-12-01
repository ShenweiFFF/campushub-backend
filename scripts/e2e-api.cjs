"use strict";

const { MongoMemoryServer } = require("mongodb-memory-server");
const mongoose = require("mongoose");

const RESOURCES = [
  { name: "Study Room 302", type: "STUDY_ROOM", location: "Library Floor 3", isAvailable: true },
  { name: "3D Printer A", type: "EQUIPMENT", location: "Maker Space", isAvailable: true },
  { name: "Chem Lab 1", type: "LAB", location: "Science Building", isAvailable: true },
  { name: "Lecture Room 201", type: "ROOM", location: "Main Hall", isAvailable: true },
];

async function main() {
  const memory = await MongoMemoryServer.create({
    binary: { version: "7.0.14" },
  });
  const uri = memory.getUri();
  process.env.MONGODB_URI = uri;
  process.env.PORT = process.env.PORT || "3000";
  process.env.JWT_SECRET = process.env.JWT_SECRET || "campushub-e2e-secret-key";

  const { default: app } = require("../dist/app.js");
  const { connectDatabase } = require("../dist/config/database.js");
  const { ResourceModel } = require("../dist/models/Resource.model.js");
  const { ReservationModel } = require("../dist/models/Reservation.model.js");

  await connectDatabase();
  await ReservationModel.deleteMany({});
  await ResourceModel.deleteMany({});
  await ResourceModel.insertMany(RESOURCES);

  app.delete("/api/v1/test/reset", async (_req, res, next) => {
    try {
      await ReservationModel.deleteMany({});
      res.status(204).end();
    } catch (error) {
      next(error);
    }
  });

  const port = Number(process.env.PORT);
  const server = app.listen(port, () => {
    console.log(`CampusHub e2e API listening on port ${port}`);
  });

  async function shutdown() {
    server.close();
    await mongoose.disconnect();
    await memory.stop();
    process.exit(0);
  }

  process.on("SIGTERM", shutdown);
  process.on("SIGINT", shutdown);
}

main().catch((error) => {
  console.error("Failed to start e2e API:", error);
  process.exit(1);
});

const express = require("express");
const cors = require("cors");
const path = require("path");

function attachMeshMiddleware(app) {
  app.use(cors());
  app.use(express.json({ limit: "2mb" }));
  app.use(express.urlencoded({ extended: true }));
  app.use("/static", express.static(path.join(__dirname, "../../static")));
  app.use("/public", express.static(path.join(__dirname, "../public")));
  app.use((req, res, next) => {
    res.setHeader("X-Mesh-Node", "GREENSBORO-DC-ALPHA");
    next();
  });
}

module.exports = { attachMeshMiddleware };

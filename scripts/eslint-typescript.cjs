"use strict";

const Module = require("module");

const typescript6 = require.resolve("@typescript/typescript6");
const originalResolveFilename = Module._resolveFilename;

Module._resolveFilename = function resolveTypescript6(request, parent, isMain, options) {
  if (request === "typescript") {
    return typescript6;
  }
  return originalResolveFilename.call(this, request, parent, isMain, options);
};

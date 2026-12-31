#!/usr/bin/env node

import WebSocket from "ws";
import axios from "axios";
import { readFileSync, writeFileSync } from "fs";
import { argv } from "node:process";
import { config } from "dotenv";
import { updatePositionTimestamp } from "../lib/util.js";
config();

const POSITION_FILE = "ship-position.json";
const API_KEY = process.env.AISSTREAM_API_KEY;
const GEOAPI_KEY = process.env.GEOAPIFY_API_KEY;
if (!process.env.SHIP_NAME) {
  console.error("Missing required environment variable: SHIP_NAME");
  process.exit(1);
}
const SHIP_NAME = process.env.SHIP_NAME.toUpperCase();
const socket = new WebSocket("wss://stream.aisstream.io/v0/stream");
console.log("🛳️  Tracking ship", SHIP_NAME);
const ROUNDING_PRECISION = 4;
const boundingBoxesFile = argv[2] || "data/mediterraneo.json";
const boundingBoxes = JSON.parse(
  readFileSync(boundingBoxesFile, { encoding: "utf8", flag: "r" })
);

socket.addEventListener("open", (_) => {
  const subscriptionMessage = {
    APIkey: API_KEY,
    BoundingBoxes: boundingBoxes,
  };
  socket.send(JSON.stringify(subscriptionMessage));
});

socket.addEventListener("error", (event) => {
  console.error(event);
});

socket.addEventListener("message", (event) => {
  const aisMessage = JSON.parse(event.data);
  const metadata = aisMessage["MetaData"];
  if (metadata["ShipName"].indexOf(SHIP_NAME) === 0) {
    console.warn("Encontrado ", metadata);
    const roundLat = metadata["latitude"].toFixed(ROUNDING_PRECISION);
    const roundLon = metadata["longitude"].toFixed(ROUNDING_PRECISION);
    axios
      .get(
        `https://api.geoapify.com/v1/geocode/reverse?lat=${roundLat}&lon=${roundLon}&apiKey=${GEOAPI_KEY}`
      )
      .then((response) => {
        const properties = response.data.features[0].properties;
        console.log(properties);
        console.log("Message type", aisMessage.MessageType);
        console.warn(
          `🛳️ Country ${properties.country}; state ${properties.state}; county ${properties.county}; type ${properties.result_type}; importance ${properties.rank.importance}`
        );
        if (properties.result_type === "amenity") {
          console.warn("🚢 En el puerto");
        }
        if (aisMessage.MessageType === "ShipStaticData") {
          console.warn(" Using ShipStaticData");
        }
        const data = {
          country: properties.country,
          state: properties.state,
          county: properties.county,
          type: properties.result_type,
          importance: properties.rank.importance,
          latitude: roundLat,
          longitude: roundLon,
          messageType: aisMessage.MessageType,
          ship: metadata.ShipName,
        };
        if ("city" in properties) {
          data.city = properties.city;
        }
        const updatedData = updatePositionTimestamp(
          readPreviousPosition(),
          data
        );
        writeFileSync(POSITION_FILE, JSON.stringify(updatedData));
      });
  }
});

function readPreviousPosition() {
  try {
    return JSON.parse(
      readFileSync(POSITION_FILE, { encoding: "utf8", flag: "r" })
    );
  } catch (error) {
    if (error.code === "ENOENT" || error instanceof SyntaxError) {
      return null;
    }
    throw error;
  }
}

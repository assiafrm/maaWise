const mongoose = require("mongoose");
const SearchWT = require("../Modal/SearchWTModal");
const wilayasData = require("../jsonfiles/algeria_wilayas_communes_clean_3.json");
const stationsData = require("../jsonfiles/stations.json");

const SECTOR_MATRIX = {
  agriculture: {
    usage: "Irrigation of authorized crops and orchards",
    allowedWaterTypes: ["treated_wastewater", "rainwater"],
  },
  collectivites: {
    usage: "Watering of public gardens and green spaces",
    allowedWaterTypes: ["treated_wastewater", "rainwater", "greywater"],
  },
  industrie: {
    usage: "Cooling, industrial washing, technical processes",
    allowedWaterTypes: ["treated_wastewater", "industrial_recycled", "rainwater"],
  },
  btp: {
    usage: "Construction site cleaning and dust control",
    allowedWaterTypes: ["treated_wastewater", "rainwater"],
  },
  lavage_auto: {
    usage: "Exterior vehicle washing",
    allowedWaterTypes: ["industrial_recycled", "treated_wastewater", "rainwater"],
  },
  sport_loisirs: {
    usage: "Watering of sports fields and green spaces",
    allowedWaterTypes: ["treated_wastewater", "rainwater"],
  },
  hotellerie: {
    usage: "Toilet flushing, cleaning and watering of green spaces",
    allowedWaterTypes: ["greywater", "rainwater"],
  },
};

const communeMap = new Map();
for (const wilaya of wilayasData) {
  for (const commune of wilaya.communes || []) {
    communeMap.set(commune.code_commune, {
      latitude: commune.latitude,
      longitude: commune.longitude,
    });
  }
}

const toRadians = (degrees) => (degrees * Math.PI) / 180;

const haversineDistanceM = (lat1, lng1, lat2, lng2) => {
  const EARTH_RADIUS_M = 6371000;
  const dLat = toRadians(lat2 - lat1);
  const dLng = toRadians(lng2 - lng1);
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(toRadians(lat1)) *
      Math.cos(toRadians(lat2)) *
      Math.sin(dLng / 2) *
      Math.sin(dLng / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return Math.round(EARTH_RADIUS_M * c);
};

class ServiceError extends Error {
  constructor(status, message) {
    super(message);
    this.status = status;
  }
}

const createSearch = async (user, data = {}) => {
  const { sector, waterType, quantityM3PerDay, commune, latitude, longitude } = data;

  if (typeof sector !== "string" || !Object.prototype.hasOwnProperty.call(SECTOR_MATRIX, sector)) {
    throw new ServiceError(
      400,
      `Invalid sector. Allowed sectors: ${Object.keys(SECTOR_MATRIX).join(", ")}.`
    );
  }

  const sectorConfig = SECTOR_MATRIX[sector];

  if (typeof waterType !== "string" || !sectorConfig.allowedWaterTypes.includes(waterType)) {
    throw new ServiceError(
      400,
      `Water type '${waterType || ""}' is not allowed for sector '${sector}'. Allowed water types: ${sectorConfig.allowedWaterTypes.join(", ")}.`
    );
  }

  const isValidQuantityInput =
    typeof quantityM3PerDay === "number" ||
    (typeof quantityM3PerDay === "string" && quantityM3PerDay.trim().length > 0);
  const parsedQuantity = isValidQuantityInput ? Number(quantityM3PerDay) : NaN;

  if (!Number.isFinite(parsedQuantity) || parsedQuantity < 1) {
    throw new ServiceError(
      400,
      "Field 'quantityM3PerDay' must be a finite number greater than or equal to 1."
    );
  }

  if (typeof commune !== "string" || !communeMap.has(commune.trim())) {
    throw new ServiceError(400, "Invalid or unknown commune code.");
  }
  const normalizedCommune = commune.trim();

  const hasLat = latitude !== undefined && latitude !== null && String(latitude).trim() !== "";
  const hasLng = longitude !== undefined && longitude !== null && String(longitude).trim() !== "";

  if (hasLat !== hasLng) {
    throw new ServiceError(400, "Both 'latitude' and 'longitude' must be provided together.");
  }

  let hasGps = false;
  let startLat;
  let startLng;
  let origin;

  if (hasLat && hasLng) {
    const validLatInput =
      typeof latitude === "number" || (typeof latitude === "string" && latitude.trim().length > 0);
    const validLngInput =
      typeof longitude === "number" || (typeof longitude === "string" && longitude.trim().length > 0);

    const latNum = validLatInput ? Number(latitude) : NaN;
    const lngNum = validLngInput ? Number(longitude) : NaN;

    if (!Number.isFinite(latNum) || !Number.isFinite(lngNum)) {
      throw new ServiceError(400, "Fields 'latitude' and 'longitude' must be valid finite numbers.");
    }

    if (latNum < 18.9 || latNum > 37.2 || lngNum < -8.7 || lngNum > 12.0) {
      throw new ServiceError(
        400,
        "GPS coordinates must be within Algeria bounds (latitude 18.9 to 37.2, longitude -8.7 to 12.0)."
      );
    }

    hasGps = true;
    startLat = latNum;
    startLng = lngNum;
    origin = "gps";
  } else {
    const communeCenter = communeMap.get(normalizedCommune);
    if (
      !communeCenter ||
      typeof communeCenter.latitude !== "number" ||
      typeof communeCenter.longitude !== "number" ||
      !Number.isFinite(communeCenter.latitude) ||
      !Number.isFinite(communeCenter.longitude)
    ) {
      throw new ServiceError(400, "Commune center coordinates are unavailable.");
    }
    startLat = communeCenter.latitude;
    startLng = communeCenter.longitude;
    origin = "commune_center";
  }

  const matchedStations = [];

  for (const station of stationsData) {
    if (station.isActive !== true) continue;
    if (!Array.isArray(station.sectors) || !station.sectors.includes(sector)) continue;
    if (
      typeof station.lat !== "number" ||
      typeof station.lng !== "number" ||
      !Number.isFinite(station.lat) ||
      !Number.isFinite(station.lng)
    ) {
      continue;
    }

    const matchingSupply = Array.isArray(station.supplies)
      ? station.supplies.find(
          (supply) =>
            supply &&
            supply.waterType === waterType &&
            typeof supply.availableM3PerDay === "number" &&
            Number.isFinite(supply.availableM3PerDay) &&
            supply.availableM3PerDay >= parsedQuantity
        )
      : null;

    if (!matchingSupply) continue;

    const distanceM = haversineDistanceM(startLat, startLng, station.lat, station.lng);

    matchedStations.push({
      stationId: station.id,
      name: station.name,
      commune: station.commune,
      phone: station.phone ?? null,
      availableM3PerDay: matchingSupply.availableM3PerDay,
      distanceM,
      lat: station.lat,
      lng: station.lng,
    });
  }

  matchedStations.sort((a, b) => a.distanceM - b.distanceM);
  const topResults = matchedStations.slice(0, 5);

  const searchPayload = {
    user: user._id,
    sector,
    waterType,
    quantityM3PerDay: parsedQuantity,
    commune: normalizedCommune,
    results: topResults,
    resultsCount: topResults.length,
  };

  if (hasGps) {
    searchPayload.gps = { lat: startLat, lng: startLng };
  }

  const savedSearch = await SearchWT.create(searchPayload);

  const message =
    topResults.length > 0
      ? "Stations found matching your search criteria."
      : "No active station matches your search criteria.";

  return {
    message,
    search: {
      ...savedSearch.toObject(),
      usage: sectorConfig.usage,
      origin,
    },
  };
};

const getMySearches = async (user, query = {}) => {
  let limit = 10;

  if (query.limit !== undefined && query.limit !== "") {
    if (!/^\d+$/.test(String(query.limit).trim())) {
      throw new ServiceError(400, "Query parameter 'limit' must be an integer between 1 and 50.");
    }
    const parsedLimit = Number(query.limit);
    if (!Number.isInteger(parsedLimit) || parsedLimit < 1 || parsedLimit > 50) {
      throw new ServiceError(400, "Query parameter 'limit' must be an integer between 1 and 50.");
    }
    limit = parsedLimit;
  }

  const searches = await SearchWT.find({ user: user._id })
    .sort({ createdAt: -1 })
    .limit(limit)
    .select("-results");

  return searches.map((search) => {
    const item = {
      _id: search._id,
      sector: search.sector,
      usage: SECTOR_MATRIX[search.sector] ? SECTOR_MATRIX[search.sector].usage : null,
      waterType: search.waterType,
      quantityM3PerDay: search.quantityM3PerDay,
      commune: search.commune,
    };

    if (search.gps && typeof search.gps.lat === "number" && typeof search.gps.lng === "number") {
      item.gps = { lat: search.gps.lat, lng: search.gps.lng };
    }

    item.resultsCount = search.resultsCount;
    item.createdAt = search.createdAt;

    return item;
  });
};

const getSearchById = async (user, id) => {
  if (!mongoose.isValidObjectId(id)) {
    throw new ServiceError(400, "Invalid search ID.");
  }

  const search = await SearchWT.findOne({ _id: id, user: user._id });
  if (!search) {
    throw new ServiceError(404, "Search not found.");
  }

  return {
    ...search.toObject(),
    usage: SECTOR_MATRIX[search.sector] ? SECTOR_MATRIX[search.sector].usage : null,
  };
};

module.exports = {
  createSearch,
  getMySearches,
  getSearchById,
};

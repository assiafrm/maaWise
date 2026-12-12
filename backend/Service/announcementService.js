const mongoose = require("mongoose");
const Anoucement = require("../Modal/AnouncementModal");

const VALID_TYPES = ["water_cut", "tip"];

class ServiceError extends Error {
  constructor(status, message, extra = {}) {
    super(message);
    this.status = status;
    Object.assign(this, extra);
  }
}

const resolveTargetCommunes = (user, communes, fullWilayas) => {
  const operatorCommunes = Array.isArray(user.communes) ? user.communes : [];
  const operatorCommuneSet = new Set(operatorCommunes);

  if (communes !== undefined && !Array.isArray(communes)) {
    throw new ServiceError(400, "Field 'communes' must be an array of commune codes.");
  }

  if (fullWilayas !== undefined && !Array.isArray(fullWilayas)) {
    throw new ServiceError(400, "Field 'fullWilayas' must be an array of 2-digit wilaya codes.");
  }

  const invalidCodes = [];
  const directCommunes = [];
  const expandedCommunes = [];

  for (const code of communes || []) {
    if (typeof code !== "string" || !operatorCommuneSet.has(code.trim())) {
      invalidCodes.push(code);
    } else {
      directCommunes.push(code.trim());
    }
  }

  for (const wilayaCode of fullWilayas || []) {
    if (typeof wilayaCode !== "string" || !/^\d{2}$/.test(wilayaCode.trim())) {
      throw new ServiceError(400, "Each wilaya code in 'fullWilayas' must be a 2-digit string.");
    }
    const prefix = wilayaCode.trim();
    for (const opCommune of operatorCommunes) {
      if (opCommune.slice(0, 2) === prefix) {
        expandedCommunes.push(opCommune);
      }
    }
  }

  if (invalidCodes.length > 0) {
    throw new ServiceError(403, "You can only target your own communes.", {
      invalidCodes: [...new Set(invalidCodes)],
    });
  }

  const targetCommunes = [...new Set([...directCommunes, ...expandedCommunes])];
  if (targetCommunes.length === 0) {
    throw new ServiceError(400, "At least one target commune is required.");
  }

  return targetCommunes;
};

const validateAnnouncementPayload = ({ type, title, message, startAt, endAt }) => {
  if (!VALID_TYPES.includes(type)) {
    throw new ServiceError(400, "Invalid announcement type. Allowed values: water_cut, tip.");
  }

  if (typeof title !== "string" || title.trim().length < 1 || title.trim().length > 120) {
    throw new ServiceError(400, "Title must be between 1 and 120 characters.");
  }

  if (typeof message !== "string" || message.trim().length < 1 || message.trim().length > 1000) {
    throw new ServiceError(400, "Message must be between 1 and 1000 characters.");
  }

  if (type === "water_cut") {
    if (startAt === undefined || startAt === null || startAt === "" || endAt === undefined || endAt === null || endAt === "") {
      throw new ServiceError(400, "Fields 'startAt' and 'endAt' are required for a water cut announcement.");
    }

    const parsedStart = new Date(startAt);
    const parsedEnd = new Date(endAt);

    if (Number.isNaN(parsedStart.getTime()) || Number.isNaN(parsedEnd.getTime())) {
      throw new ServiceError(400, "Fields 'startAt' and 'endAt' must be valid ISO dates.");
    }

    if (parsedEnd.getTime() <= parsedStart.getTime()) {
      throw new ServiceError(400, "Field 'endAt' must be strictly after 'startAt'.");
    }

    return {
      type,
      title: title.trim(),
      message: message.trim(),
      startAt: parsedStart,
      endAt: parsedEnd,
    };
  }

  return {
    type,
    title: title.trim(),
    message: message.trim(),
  };
};

const createAnnouncement = async (user, data = {}) => {
  const { type, title, message, communes, fullWilayas, startAt, endAt } = data;

  const validated = validateAnnouncementPayload({ type, title, message, startAt, endAt });
  const targetCommunes = resolveTargetCommunes(user, communes, fullWilayas);

  const payload = {
    operator: user._id,
    type: validated.type,
    title: validated.title,
    message: validated.message,
    communes: targetCommunes,
  };

  if (validated.type === "water_cut") {
    payload.startAt = validated.startAt;
    payload.endAt = validated.endAt;
  }

  const announcement = await Anoucement.create(payload);
  return announcement;
};

const getMyAnnouncements = async (user, query = {}) => {
  const filter = { operator: user._id };

  if (query.type !== undefined && query.type !== "") {
    if (!VALID_TYPES.includes(query.type)) {
      throw new ServiceError(400, "Invalid type filter. Allowed values: water_cut, tip.");
    }
    filter.type = query.type;
  }

  const announcements = await Anoucement.find(filter).sort({ createdAt: -1 });
  return announcements;
};

const updateAnnouncement = async (user, id, data = {}) => {
  if (!mongoose.isValidObjectId(id)) {
    throw new ServiceError(400, "Invalid announcement ID.");
  }

  const announcement = await Anoucement.findById(id);
  if (!announcement) {
    throw new ServiceError(404, "Announcement not found.");
  }

  if (String(announcement.operator) !== String(user._id)) {
    throw new ServiceError(403, "You are not authorized to update this announcement.");
  }

  const nextType = data.type !== undefined ? data.type : announcement.type;
  const nextTitle = data.title !== undefined ? data.title : announcement.title;
  const nextMessage = data.message !== undefined ? data.message : announcement.message;
  const nextStartAt = data.startAt !== undefined ? data.startAt : announcement.startAt;
  const nextEndAt = data.endAt !== undefined ? data.endAt : announcement.endAt;

  const validated = validateAnnouncementPayload({
    type: nextType,
    title: nextTitle,
    message: nextMessage,
    startAt: nextStartAt,
    endAt: nextEndAt,
  });

  const hasCommuneUpdate = data.communes !== undefined || data.fullWilayas !== undefined;
  const nextCommunes = hasCommuneUpdate
    ? resolveTargetCommunes(user, data.communes, data.fullWilayas)
    : resolveTargetCommunes(user, announcement.communes, undefined);

  announcement.type = validated.type;
  announcement.title = validated.title;
  announcement.message = validated.message;
  announcement.communes = nextCommunes;

  if (validated.type === "water_cut") {
    announcement.startAt = validated.startAt;
    announcement.endAt = validated.endAt;
  } else {
    announcement.startAt = undefined;
    announcement.endAt = undefined;
  }

  await announcement.save();
  return announcement;
};

const deleteAnnouncement = async (user, id) => {
  if (!mongoose.isValidObjectId(id)) {
    throw new ServiceError(400, "Invalid announcement ID.");
  }

  const announcement = await Anoucement.findById(id);
  if (!announcement) {
    throw new ServiceError(404, "Announcement not found.");
  }

  if (String(announcement.operator) !== String(user._id)) {
    throw new ServiceError(403, "You are not authorized to delete this announcement.");
  }

  await announcement.deleteOne();
};

const getCitizenAnnouncements = async (user, query = {}) => {
  const filter = { communes: user.commune };

  if (query.type !== undefined && query.type !== "") {
    if (!VALID_TYPES.includes(query.type)) {
      throw new ServiceError(400, "Invalid type filter. Allowed values: water_cut, tip.");
    }
    filter.type = query.type;
  }

  const announcements = await Anoucement.find(filter)
    .sort({ createdAt: -1 })
    .limit(50)
    .populate("operator", "operatorName");

  return announcements.map((ann) => ({
    _id: ann._id,
    type: ann.type,
    title: ann.title,
    message: ann.message,
    startAt: ann.startAt ?? null,
    endAt: ann.endAt ?? null,
    createdAt: ann.createdAt,
    operatorName: ann.operator ? ann.operator.operatorName : null,
  }));
};

module.exports = {
  createAnnouncement,
  getMyAnnouncements,
  updateAnnouncement,
  deleteAnnouncement,
  getCitizenAnnouncements,
};

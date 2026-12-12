const fs = require("fs");
const path = require("path");
const mongoose = require("mongoose");
const LeakReport = require("../Modal/ReportModal");
const Notification = require("../Modal/NotificationModal");
const wilayasData = require("../jsonfiles/algeria_wilayas_communes_clean_3.json");

const validCommunesSet = new Set();
for (const wilaya of wilayasData) {
  for (const commune of wilaya.communes || []) {
    validCommunesSet.add(commune.code_commune);
  }
}

const VALID_STATUSES = ["not_processed", "in_progress", "resolved", "rejected"];
const UPDATABLE_STATUSES = ["in_progress", "resolved", "rejected"];
const VOTE_VALUES = ["confirm", "deny"];

const countVotesByValue = (votes = [], value) => {
  let count = 0;
  for (const vote of votes) {
    if (vote.value === value) {
      count += 1;
    }
  }
  return count;
};

const formatReportWithoutVotes = (reportDoc) => {
  const obj = typeof reportDoc.toObject === "function" ? reportDoc.toObject() : { ...reportDoc };
  const denyCount = countVotesByValue(obj.votes, "deny");
  delete obj.votes;
  return {
    ...obj,
    denyCount,
  };
};

const removeFileSafe = async (filePath) => {
  if (!filePath) return;
  try {
    await fs.promises.unlink(filePath);
  } catch (_) {
    // Ignore errors when the file does not exist or was already removed
  }
};

// POST /api/reports
const createReport = async (req, res) => {
  const cleanupUploadedFile = () => removeFileSafe(req.file && req.file.path);

  try {
    if (!req.file) {
      return res.status(400).json({
        success: false,
        message: "Photo is required.",
      });
    }

    const { description, commune, latitude, longitude, accuracy } = req.body || {};

    if (typeof description !== "string" || description.trim().length === 0) {
      await cleanupUploadedFile();
      return res.status(400).json({
        success: false,
        message: "Description is required.",
      });
    }

    if (description.trim().length > 1000) {
      await cleanupUploadedFile();
      return res.status(400).json({
        success: false,
        message: "Description must not exceed 1000 characters.",
      });
    }

    if (typeof commune !== "string" || !validCommunesSet.has(commune.trim())) {
      await cleanupUploadedFile();
      return res.status(400).json({
        success: false,
        message: "Invalid or unknown commune code.",
      });
    }

    const hasLat = latitude !== undefined && latitude !== null && String(latitude).trim() !== "";
    const hasLng = longitude !== undefined && longitude !== null && String(longitude).trim() !== "";
    const lat = hasLat ? Number(latitude) : NaN;
    const lng = hasLng ? Number(longitude) : NaN;

    if (!Number.isFinite(lat) || !Number.isFinite(lng)) {
      await cleanupUploadedFile();
      return res.status(400).json({
        success: false,
        message: "Valid numeric latitude and longitude are required.",
      });
    }

    if (lat < 18.9 || lat > 37.2 || lng < -8.7 || lng > 12.0) {
      await cleanupUploadedFile();
      return res.status(400).json({
        success: false,
        message: "GPS coordinates must be within Algeria bounds (latitude 18.9 to 37.2, longitude -8.7 to 12.0).",
      });
    }

    let parsedAccuracy;
    if (accuracy !== undefined && accuracy !== null && String(accuracy).trim() !== "") {
      parsedAccuracy = Number(accuracy);
      if (!Number.isFinite(parsedAccuracy) || parsedAccuracy <= 0) {
        await cleanupUploadedFile();
        return res.status(400).json({
          success: false,
          message: "Accuracy must be a positive number.",
        });
      }
    }

    const oneHourAgo = new Date(Date.now() - 60 * 60 * 1000);
    const recentReportsCount = await LeakReport.countDocuments({
      reporter: req.user._id,
      createdAt: { $gte: oneHourAgo },
    });

    if (recentReportsCount >= 5) {
      await cleanupUploadedFile();
      return res.status(429).json({
        success: false,
        message: "Report limit reached. You can submit up to 5 reports per hour.",
      });
    }

    const location = {
      type: "Point",
      coordinates: [lng, lat],
    };
    if (parsedAccuracy !== undefined) {
      location.accuracyM = parsedAccuracy;
    }

    const report = await LeakReport.create({
      reporter: req.user._id,
      description: description.trim(),
      photo: `/Uploads/${req.file.filename}`,
      location,
      commune: commune.trim(),
    });

    return res.status(201).json({
      success: true,
      report: formatReportWithoutVotes(report),
    });
  } catch (err) {
    await cleanupUploadedFile();
    return res.status(500).json({
      success: false,
      message: "Server error while creating report.",
    });
  }
};

// GET /api/reports/mine
const getMyReports = async (req, res) => {
  try {
    const reports = await LeakReport.find({ reporter: req.user._id }).sort({ createdAt: -1 });

    return res.status(200).json({
      success: true,
      reports: reports.map(formatReportWithoutVotes),
    });
  } catch (err) {
    return res.status(500).json({
      success: false,
      message: "Server error while fetching your reports.",
    });
  }
};

// GET /api/reports/neighbours
const getNeighbourReports = async (req, res) => {
  try {
    const reports = await LeakReport.find({
      commune: req.user.commune,
      status: { $in: ["not_processed", "in_progress"] },
    })
      .sort({ createdAt: -1 })
      .limit(20);

    const userIdStr = String(req.user._id);

    const formattedReports = reports.map((report) => {
      const votes = report.votes || [];
      const userVote = votes.find((v) => String(v.user) === userIdStr);

      return {
        _id: report._id,
        description: report.description,
        photo: report.photo,
        location: report.location,
        commune: report.commune,
        status: report.status,
        createdAt: report.createdAt,
        confirmCount: report.confirmCount,
        denyCount: countVotesByValue(votes, "deny"),
        myVote: userVote ? userVote.value : null,
        isMine: String(report.reporter) === userIdStr,
      };
    });

    return res.status(200).json({
      success: true,
      reports: formattedReports,
    });
  } catch (err) {
    return res.status(500).json({
      success: false,
      message: "Server error while fetching neighbour reports.",
    });
  }
};

// POST /api/reports/:id/vote
const voteReport = async (req, res) => {
  try {
    const { id } = req.params;
    const { value } = req.body || {};

    if (!mongoose.isValidObjectId(id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid report ID.",
      });
    }

    if (!VOTE_VALUES.includes(value)) {
      return res.status(400).json({
        success: false,
        message: "Vote value must be 'confirm' or 'deny'.",
      });
    }

    const report = await LeakReport.findById(id);
    if (!report) {
      return res.status(404).json({
        success: false,
        message: "Report not found.",
      });
    }

    if (req.user.commune !== report.commune) {
      return res.status(403).json({
        success: false,
        message: "You can only vote on reports in your own commune.",
      });
    }

    if (String(report.reporter) === String(req.user._id)) {
      return res.status(403).json({
        success: false,
        message: "You cannot vote on your own report.",
      });
    }

    if (report.status === "resolved" || report.status === "rejected") {
      return res.status(400).json({
        success: false,
        message: "Voting is closed for resolved or rejected reports.",
      });
    }

    const userIdStr = String(req.user._id);
    const existingVote = report.votes.find((v) => String(v.user) === userIdStr);

    if (existingVote && existingVote.value === value) {
      return res.status(200).json({
        success: true,
        confirmCount: report.confirmCount,
        denyCount: countVotesByValue(report.votes, "deny"),
        myVote: value,
      });
    }

    if (existingVote) {
      existingVote.value = value;
    } else {
      report.votes.push({ user: req.user._id, value });
    }

    report.confirmCount = countVotesByValue(report.votes, "confirm");
    await report.save();

    const denyCount = countVotesByValue(report.votes, "deny");

    if (value === "confirm" && [1, 5, 10].includes(report.confirmCount)) {
      const notificationMessage =
        report.confirmCount === 1
          ? "1 neighbour confirmed your report"
          : `${report.confirmCount} neighbours confirmed your report`;

      await Notification.create({
        user: report.reporter,
        type: "report_confirmed",
        report: report._id,
        message: notificationMessage,
      });
    }

    return res.status(200).json({
      success: true,
      confirmCount: report.confirmCount,
      denyCount,
      myVote: value,
    });
  } catch (err) {
    return res.status(500).json({
      success: false,
      message: "Server error while submitting vote.",
    });
  }
};

// DELETE /api/reports/:id
const deleteReport = async (req, res) => {
  try {
    const { id } = req.params;

    if (!mongoose.isValidObjectId(id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid report ID.",
      });
    }

    const report = await LeakReport.findById(id);
    if (!report) {
      return res.status(404).json({
        success: false,
        message: "Report not found.",
      });
    }

    if (String(report.reporter) !== String(req.user._id)) {
      return res.status(403).json({
        success: false,
        message: "You are not allowed to delete this report.",
      });
    }

    if (report.status !== "not_processed") {
      return res.status(400).json({
        success: false,
        message: "Only unprocessed reports can be deleted.",
      });
    }

    const photoDiskPath = report.photo
      ? path.join(__dirname, "..", "Uploads", path.basename(report.photo))
      : null;

    await report.deleteOne();
    await removeFileSafe(photoDiskPath);

    return res.status(200).json({
      success: true,
      message: "Report deleted successfully.",
    });
  } catch (err) {
    return res.status(500).json({
      success: false,
      message: "Server error while deleting report.",
    });
  }
};

// GET /api/reports (operator)
const getOperatorReports = async (req, res) => {
  try {
    const { status } = req.query;
    const filter = {
      commune: { $in: req.user.communes || [] },
    };

    if (status !== undefined && status !== "") {
      if (!VALID_STATUSES.includes(status)) {
        return res.status(400).json({
          success: false,
          message: "Invalid status filter. Allowed values: not_processed, in_progress, resolved, rejected.",
        });
      }
      filter.status = status;
    }

    const reports = await LeakReport.find(filter)
      .sort({ createdAt: -1 })
      .populate("reporter", "firstName lastName");

    return res.status(200).json({
      success: true,
      reports: reports.map(formatReportWithoutVotes),
    });
  } catch (err) {
    return res.status(500).json({
      success: false,
      message: "Server error while fetching reports.",
    });
  }
};

// GET /api/reports/map (operator)
const getReportsMap = async (req, res) => {
  try {
    const { status } = req.query;
    const filter = {
      commune: { $in: req.user.communes || [] },
      status: { $in: ["not_processed", "in_progress"] },
    };

    if (status !== undefined && status !== "") {
      if (!VALID_STATUSES.includes(status)) {
        return res.status(400).json({
          success: false,
          message: "Invalid status filter. Allowed values: not_processed, in_progress, resolved, rejected.",
        });
      }
      filter.status = status;
    }

    const reports = await LeakReport.find(filter)
      .select("location.coordinates status commune createdAt confirmCount votes")
      .sort({ createdAt: -1 });

    const points = reports.map((report) => {
      const coords = (report.location && report.location.coordinates) || [];
      return {
        _id: report._id,
        lat: coords[1],
        lng: coords[0],
        status: report.status,
        commune: report.commune,
        createdAt: report.createdAt,
        confirmCount: report.confirmCount,
        denyCount: countVotesByValue(report.votes, "deny"),
      };
    });

    return res.status(200).json({
      success: true,
      points,
    });
  } catch (err) {
    return res.status(500).json({
      success: false,
      message: "Server error while fetching map points.",
    });
  }
};

// GET /api/reports/:id (operator or author)
const getReportById = async (req, res) => {
  try {
    const { id } = req.params;

    if (!mongoose.isValidObjectId(id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid report ID.",
      });
    }

    const report = await LeakReport.findById(id).populate("reporter", "firstName lastName");
    if (!report) {
      return res.status(404).json({
        success: false,
        message: "Report not found.",
      });
    }

    const isOperatorForCommune =
      req.user.role === "operator" &&
      Array.isArray(req.user.communes) &&
      req.user.communes.includes(report.commune);

    const isAuthor =
      req.user.role === "citizen" &&
      report.reporter &&
      String(report.reporter._id) === String(req.user._id);

    if (!isOperatorForCommune && !isAuthor) {
      return res.status(403).json({
        success: false,
        message: "You are not authorized to view this report.",
      });
    }

    return res.status(200).json({
      success: true,
      report: formatReportWithoutVotes(report),
    });
  } catch (err) {
    return res.status(500).json({
      success: false,
      message: "Server error while fetching report details.",
    });
  }
};

// PATCH /api/reports/:id/status (operator)
const updateReportStatus = async (req, res) => {
  try {
    const { id } = req.params;
    const { status, operatorNote } = req.body || {};

    if (!mongoose.isValidObjectId(id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid report ID.",
      });
    }

    if (!UPDATABLE_STATUSES.includes(status)) {
      return res.status(400).json({
        success: false,
        message: "Invalid status. Allowed values: in_progress, resolved, rejected.",
      });
    }

    if (operatorNote !== undefined && operatorNote !== null) {
      if (typeof operatorNote !== "string") {
        return res.status(400).json({
          success: false,
          message: "Operator note must be a string.",
        });
      }
      if (operatorNote.trim().length > 500) {
        return res.status(400).json({
          success: false,
          message: "Operator note must not exceed 500 characters.",
        });
      }
    }

    const report = await LeakReport.findById(id);
    if (!report) {
      return res.status(404).json({
        success: false,
        message: "Report not found.",
      });
    }

    if (!Array.isArray(req.user.communes) || !req.user.communes.includes(report.commune)) {
      return res.status(403).json({
        success: false,
        message: "You are not authorized to manage reports for this commune.",
      });
    }

    report.status = status;
    if (typeof operatorNote === "string") {
      report.operatorNote = operatorNote.trim();
    }
    report.statusUpdatedAt = new Date();
    await report.save();

    const statusDescriptions = {
      in_progress: "is now in progress",
      resolved: "has been resolved",
      rejected: "has been rejected",
    };

    const noteText = typeof report.operatorNote === "string" ? report.operatorNote.trim() : "";
    const notificationMessage = `Your leak report ${statusDescriptions[status]}.${
      noteText ? ` Operator note: ${noteText}` : ""
    }`;

    await Notification.create({
      user: report.reporter,
      type: "report_status",
      report: report._id,
      message: notificationMessage,
    });

    return res.status(200).json({
      success: true,
      report: formatReportWithoutVotes(report),
    });
  } catch (err) {
    return res.status(500).json({
      success: false,
      message: "Server error while updating report status.",
    });
  }
};

module.exports = {
  createReport,
  getMyReports,
  getNeighbourReports,
  voteReport,
  deleteReport,
  getOperatorReports,
  getReportsMap,
  getReportById,
  updateReportStatus,
};

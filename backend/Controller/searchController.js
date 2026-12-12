const searchService = require("../Service/searchService");

const handleError = (res, err, fallbackMessage) => {
  if (err && err.status) {
    return res.status(err.status).json({
      success: false,
      message: err.message,
    });
  }

  return res.status(500).json({
    success: false,
    message: fallbackMessage,
  });
};

// POST /api/searches
const createSearch = async (req, res) => {
  try {
    const { message, search } = await searchService.createSearch(req.user, req.body);
    return res.status(201).json({
      success: true,
      message,
      search,
    });
  } catch (err) {
    return handleError(res, err, "Server error while executing water station search.");
  }
};

// GET /api/searches/mine
const getMySearches = async (req, res) => {
  try {
    const searches = await searchService.getMySearches(req.user, req.query);
    return res.status(200).json({
      success: true,
      searches,
    });
  } catch (err) {
    return handleError(res, err, "Server error while fetching search history.");
  }
};

// GET /api/searches/:id
const getSearchById = async (req, res) => {
  try {
    const search = await searchService.getSearchById(req.user, req.params.id);
    return res.status(200).json({
      success: true,
      search,
    });
  } catch (err) {
    return handleError(res, err, "Server error while fetching search details.");
  }
};

module.exports = {
  createSearch,
  getMySearches,
  getSearchById,
};

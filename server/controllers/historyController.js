const SearchHistory = require('../models/SearchHistory');

// GET /api/history — get recent 10 searches
const getHistory = async (req, res, next) => {
  try {
    const history = await SearchHistory.find({ userId: req.user.id })
      .sort({ timestamp: -1 })
      .limit(10);
    res.status(200).json({ success: true, history });
  } catch (error) {
    next(error);
  }
};

// DELETE /api/history — clear all history
const clearHistory = async (req, res, next) => {
  try {
    await SearchHistory.deleteMany({ userId: req.user.id });
    res.status(200).json({ success: true, message: 'Search history cleared.' });
  } catch (error) {
    next(error);
  }
};

module.exports = { getHistory, clearHistory };

const express = require('express');
const Plant = require('../models/Plant');

const router = express.Router();

router.get('/', async (req, res, next) => {
  try {
    const { category, search } = req.query;
    const filter = {};

    if (category && category !== 'All') filter.category = category;
    if (search) filter.name = { $regex: String(search).trim(), $options: 'i' };

    const plants = await Plant.find(filter).sort({ createdAt: -1 });
    res.status(200).json({ success: true, count: plants.length, data: plants });
  } catch (error) {
    next(error);
  }
});

router.get('/categories', async (req, res, next) => {
  try {
    const categories = await Plant.distinct('category');
    res.status(200).json({ success: true, data: categories.sort() });
  } catch (error) {
    next(error);
  }
});

router.get('/:id', async (req, res, next) => {
  try {
    const plant = await Plant.findById(req.params.id);
    if (!plant) return res.status(404).json({ success: false, message: 'Plant not found.' });
    res.status(200).json({ success: true, data: plant });
  } catch (error) {
    next(error);
  }
});

module.exports = router;

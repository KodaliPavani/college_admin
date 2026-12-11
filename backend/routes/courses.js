const express = require('express');
const mongoose = require('mongoose');
const Course = require('../models/course');

const router = express.Router();

router.get('/', async (req, res) => {
  const courses = await Course.find().sort({ name: 1 });
  res.json(courses);
});

router.post('/', async (req, res) => {
  const { courseCode, name, department } = req.body || {};
  const course = await Course.create({ courseCode, name, department });
  return res.status(201).json(course);
});

router.get('/:id', async (req, res) => {
  if (!mongoose.isObjectIdOrHexString(req.params.id)) {
    return res.status(400).json({ error: 'Invalid course ID' });
  }

  const course = await Course.findById(req.params.id);
  if (!course) {
    return res.status(404).json({ error: 'Course not found' });
  }

  return res.json(course);
});

module.exports = router;

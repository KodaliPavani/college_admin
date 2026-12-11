const mongoose = require('mongoose');
const Course = require('../models/course');

async function validateCourseAssignments(fields) {
  if (!Object.prototype.hasOwnProperty.call(fields, 'courses')) {
    return null;
  }
  if (!Array.isArray(fields.courses)) {
    return 'Courses must be an array of course IDs';
  }
  if (!fields.courses.every((id) => mongoose.isObjectIdOrHexString(id))) {
    return 'Courses must contain valid course IDs';
  }

  fields.courses = [...new Set(fields.courses.map(String))];
  const found = await Course.countDocuments({ _id: { $in: fields.courses } });
  if (found !== fields.courses.length) {
    return 'One or more selected courses do not exist';
  }
  return null;
}

module.exports = validateCourseAssignments;

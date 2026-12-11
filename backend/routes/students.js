const Student = require('../models/student');
const createCrudRouter = require('./crudRouter');
const validateCourseAssignments = require('./validateCourseAssignments');

module.exports = createCrudRouter(Student, [
  'studentId',
  'name',
  'email',
  'department',
  'course',
  'courses',
  'year',
  'semester',
  'phone'
], validateCourseAssignments);

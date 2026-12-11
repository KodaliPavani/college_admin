const Faculty = require('../models/faculty');
const createCrudRouter = require('./crudRouter');
const validateCourseAssignments = require('./validateCourseAssignments');

module.exports = createCrudRouter(Faculty, [
  'employeeId',
  'name',
  'email',
  'department',
  'designation',
  'courses',
  'phone'
], validateCourseAssignments);

const mongoose = require('mongoose');

const collegeAdminSchema = new mongoose.Schema({}, { strict: false });

module.exports = mongoose.model('CollegeAdmin', collegeAdminSchema, 'college_admin');

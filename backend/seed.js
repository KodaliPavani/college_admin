require('dotenv').config();
const mongoose = require('mongoose');
const connectDB = require('./config/db');
const Course = require('./models/course');
const Faculty = require('./models/faculty');
const Student = require('./models/student');

const departments = [
  'Computer Science',
  'Information Technology',
  'Electrical Engineering',
  'Electronics and Communication',
  'Mechanical Engineering'
];

const degreePrograms = [
  'BSc Computer Science',
  'BSc Information Technology',
  'BE Electrical Engineering',
  'BE Electronics and Communication',
  'BE Mechanical Engineering'
];

const courseSeed = [
  ['CS-101', 'Introduction to Programming', departments[0]],
  ['CS-102', 'Data Structures and Algorithms', departments[0]],
  ['CS-103', 'Object-Oriented Programming', departments[0]],
  ['CS-104', 'Database Management Systems', departments[0]],
  ['CS-105', 'Operating Systems', departments[0]],
  ['CS-106', 'Software Engineering', departments[0]],
  ['IT-201', 'Web Application Development', departments[1]],
  ['IT-202', 'Computer Networks', departments[1]],
  ['IT-203', 'Cloud Computing', departments[1]],
  ['IT-204', 'Information Security', departments[1]],
  ['IT-205', 'Mobile Application Development', departments[1]],
  ['IT-206', 'Systems Administration', departments[1]],
  ['EE-301', 'Circuit Analysis', departments[2]],
  ['EE-302', 'Digital Logic Design', departments[2]],
  ['EE-303', 'Electrical Machines', departments[2]],
  ['EE-304', 'Power Systems', departments[2]],
  ['EE-305', 'Control Systems', departments[2]],
  ['EE-306', 'Renewable Energy Systems', departments[2]],
  ['EC-401', 'Analog Electronics', departments[3]],
  ['EC-402', 'Digital Signal Processing', departments[3]],
  ['EC-403', 'Microprocessors and Microcontrollers', departments[3]],
  ['EC-404', 'Communication Systems', departments[3]],
  ['EC-405', 'Embedded Systems', departments[3]],
  ['EC-406', 'VLSI Design', departments[3]],
  ['ME-501', 'Engineering Mechanics', departments[4]],
  ['ME-502', 'Thermodynamics', departments[4]],
  ['ME-503', 'Fluid Mechanics', departments[4]],
  ['ME-504', 'Manufacturing Technology', departments[4]],
  ['ME-505', 'Machine Design', departments[4]],
  ['ME-506', 'Heat Transfer', departments[4]]
].map(([courseCode, name, department]) => ({ courseCode, name, department }));

const studentFirstNames = [
  'Jordan', 'Taylor', 'Casey', 'Morgan', 'Avery', 'Riley', 'Cameron', 'Jamie',
  'Quinn', 'Alex', 'Skyler', 'Dakota', 'Reese', 'Rowan', 'Parker', 'Hayden',
  'Finley', 'Emerson', 'Sidney', 'Kendall'
];

const studentLastNames = [
  'Lee', 'Patel', 'Shah', 'Kumar', 'Garcia', 'Brown', 'Wilson', 'Chen', 'Singh', 'Martin'
];

const facultyFirstNames = [
  'Alex', 'Michael', 'Priya', 'Ananya', 'Daniel', 'Sara', 'David', 'Meera',
  'Robert', 'Emily', 'Arjun', 'Nisha', 'James', 'Aisha', 'William', 'Kavya',
  'Thomas', 'Sofia', 'Rahul', 'Grace'
];

const facultyLastNames = [
  'Morgan', 'Chen', 'Patel', 'Singh', 'Brown', 'Rao', 'Davis', 'Kumar', 'Wilson', 'Shah',
  'Martin', 'Gupta', 'Taylor', 'Iyer', 'White', 'Das', 'Clark', 'Nair', 'Thomas', 'Lewis'
];

function courseIdsForDepartment(courseIds, departmentIndex, positions) {
  const departmentStart = departmentIndex * 6;
  return positions.map((position) => courseIds[departmentStart + (position % 6)]);
}

async function seedCourses() {
  const results = await Promise.all(
    courseSeed.map((record) =>
      Course.updateOne(
        { courseCode: record.courseCode },
        { $setOnInsert: record },
        { upsert: true }
      )
    )
  );

  const courseRecords = await Course.find({
    courseCode: { $in: courseSeed.map(({ courseCode }) => courseCode) }
  }).select('_id courseCode');
  const courseIdsByCode = new Map(courseRecords.map((record) => [record.courseCode, record._id]));
  if (courseIdsByCode.size !== courseSeed.length) {
    throw new Error('Could not resolve every seeded course after upsert');
  }

  return {
    inserted: results.reduce((count, result) => count + result.upsertedCount, 0),
    courseIds: courseSeed.map(({ courseCode }) => courseIdsByCode.get(courseCode))
  };
}

async function seed() {
  try {
    await connectDB();
    const { inserted: coursesInserted, courseIds } = await seedCourses();

    const facultySeed = facultyFirstNames.map((firstName, index) => {
      const employeeId = `FAC-${String(index + 1).padStart(3, '0')}`;
      const departmentIndex = Math.floor(index / 4);
      return {
        employeeId,
        name: `${firstName} ${facultyLastNames[index]}`,
        email: index === 0
          ? 'alex.morgan.faculty@example.edu'
          : `faculty.${employeeId.toLowerCase()}@example.invalid`,
        department: departments[departmentIndex],
        designation: ['Assistant Professor', 'Associate Professor', 'Professor', 'Lecturer'][index % 4],
        phone: `555-${String(2000 + index)}`,
        courses: courseIdsForDepartment(courseIds, departmentIndex, [index % 4, (index % 4) + 1, (index % 4) + 2])
      };
    });

    const studentSeed = Array.from({ length: 200 }, (_, index) => {
      const studentId = `STU-${String(index + 1).padStart(3, '0')}`;
      const departmentIndex = index % departments.length;
      return {
        studentId,
        name: `${studentFirstNames[index % studentFirstNames.length]} ${studentLastNames[Math.floor(index / studentFirstNames.length)]}`,
        email: index === 0
          ? 'jordan.lee.student@example.edu'
          : `student.${studentId.toLowerCase()}@example.invalid`,
        department: departments[departmentIndex],
        course: degreePrograms[departmentIndex],
        year: (Math.floor(index / departments.length) % 4) + 1,
        semester: ((Math.floor(index / departments.length) % 4) * 2) + ((index % 2) + 1),
        phone: `555-${String(3000 + index)}`,
        courses: courseIdsForDepartment(courseIds, departmentIndex, [index % 6, (index % 6) + 3])
      };
    });

    const facultyResults = await Promise.all(
      facultySeed.map((record) =>
        Faculty.updateOne(
          { employeeId: record.employeeId },
          { $setOnInsert: record },
          { upsert: true }
        )
      )
    );
    const studentResults = await Promise.all(
      studentSeed.map((record) =>
        Student.updateOne(
          { studentId: record.studentId },
          { $setOnInsert: record },
          { upsert: true }
        )
      )
    );

    const [existingSeedFaculty, existingSeedStudent] = await Promise.all([
      Faculty.updateOne(
        { employeeId: 'FAC-001', email: 'alex.morgan.faculty@example.edu', courses: { $exists: false } },
        { $set: { courses: facultySeed[0].courses } }
      ),
      Student.updateOne(
        { studentId: 'STU-001', email: 'jordan.lee.student@example.edu', courses: { $exists: false } },
        { $set: { courses: studentSeed[0].courses } }
      )
    ]);

    const facultyInserted = facultyResults.reduce((count, result) => count + result.upsertedCount, 0);
    const studentsInserted = studentResults.reduce((count, result) => count + result.upsertedCount, 0);
    const [courseCount, facultyCount, studentCount] = await Promise.all([
      Course.countDocuments(),
      Faculty.countDocuments(),
      Student.countDocuments()
    ]);
    console.log(
      `Seed complete: ${coursesInserted} new courses, ${studentsInserted} new students, ` +
      `${facultyInserted} new faculty. Database totals: ${courseCount} courses, ` +
      `${studentCount} students, ${facultyCount} faculty.`
    );
    if (existingSeedFaculty.modifiedCount || existingSeedStudent.modifiedCount) {
      console.log('Added course assignments to the original seed records that had none.');
    }
  } catch (err) {
    console.error('Seed failed:', err.message);
    process.exitCode = 1;
  } finally {
    try {
      await mongoose.disconnect();
    } catch (err) {
      console.error('MongoDB disconnect failed:', err.message);
      process.exitCode = 1;
    }
  }
}

seed();

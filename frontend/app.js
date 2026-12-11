(function () {
  const apiBase = (window.COLLEGE_API_BASE || "http://localhost:5000/api").replace(/\/$/, "");
  const page = document.body.dataset.page;
  const notice = document.getElementById("notice");

  const recordTypes = {
    student: {
      endpoint: "students",
      label: "student",
      fields: ["studentId", "name", "email", "department", "course", "year", "semester", "phone"],
      associationLabel: "Enrolled courses"
    },
    faculty: {
      endpoint: "faculty",
      label: "faculty member",
      fields: ["employeeId", "name", "email", "department", "designation", "phone"],
      associationLabel: "Courses"
    }
  };

  function showNotice(message, isSuccess) {
    if (!notice) return;
    notice.textContent = message;
    notice.classList.toggle("is-visible", Boolean(message));
    notice.classList.toggle("is-success", Boolean(isSuccess));
  }

  async function request(url, options) {
    const response = await fetch(url, options);
    if (response.status === 204) return null;

    const contentType = response.headers.get("content-type") || "";
    const payload = contentType.includes("application/json")
      ? await response.json()
      : await response.text();

    if (!response.ok) {
      const message = payload && typeof payload === "object" && payload.error
        ? payload.error
        : `Request failed (${response.status})`;
      throw new Error(message);
    }
    return payload;
  }

  function cell(text) {
    const element = document.createElement("td");
    element.textContent = text == null || text === "" ? "—" : String(text);
    return element;
  }

  function courseLabel(course) {
    return `${course.courseCode} — ${course.name}`;
  }

  function courseNames(record, coursesById) {
    return (record.courses || [])
      .map((courseId) => coursesById.get(String(courseId)))
      .filter(Boolean)
      .map(courseLabel);
  }

  async function loadList(type) {
    const config = recordTypes[type];
    const tbody = document.getElementById("recordsTableBody");
    const count = document.getElementById("recordCount");
    const search = document.getElementById("searchInput");
    const courseFilter = document.getElementById("courseFilter");
    if (!config || !tbody) return;

    try {
      const [records, courses] = await Promise.all([
        request(`${apiBase}/${config.endpoint}`),
        request(`${apiBase}/courses`)
      ]);
      if (!Array.isArray(records) || !Array.isArray(courses)) {
        throw new Error("The server returned an unexpected response.");
      }

      const coursesById = new Map(courses.map((course) => [String(course._id), course]));
      if (courseFilter) {
        courses.forEach((course) => {
          const option = document.createElement("option");
          option.value = course._id;
          option.textContent = courseLabel(course);
          courseFilter.append(option);
        });
        const requestedCourseId = new URLSearchParams(window.location.search).get("courseId");
        if (requestedCourseId && coursesById.has(requestedCourseId)) {
          courseFilter.value = requestedCourseId;
        }
      }

      function render() {
        const query = search ? search.value.trim().toLowerCase() : "";
        const selectedCourse = courseFilter ? courseFilter.value : "";
        const visibleRecords = records.filter((record) => {
          const assignedCourses = courseNames(record, coursesById);
          const searchable = config.fields
            .map((field) => record[field] || "")
            .concat(assignedCourses)
            .join(" ")
            .toLowerCase();
          const matchesSearch = searchable.includes(query);
          const matchesCourse = !selectedCourse
            || (record.courses || []).some((courseId) => String(courseId) === selectedCourse);
          return matchesSearch && matchesCourse;
        });

        tbody.replaceChildren();
        if (count) {
          count.textContent = `${visibleRecords.length} ${visibleRecords.length === 1 ? config.label : `${config.label}s`}`;
        }
        if (visibleRecords.length === 0) {
          const row = document.createElement("tr");
          const empty = document.createElement("td");
          empty.colSpan = config.fields.length + 2;
          empty.className = "table-empty";
          empty.textContent = records.length === 0
            ? `No ${config.label}s have been added yet.`
            : "No records match your search or course filter.";
          row.append(empty);
          tbody.append(row);
          return;
        }

        visibleRecords.forEach((record) => {
          const row = document.createElement("tr");
          config.fields.forEach((field) => row.append(cell(record[field])));
          row.append(cell(courseNames(record, coursesById).join(", ")));

          const actions = document.createElement("td");
          const editLink = document.createElement("a");
          editLink.className = "table-link";
          editLink.href = `edit-${type}.html?id=${encodeURIComponent(record._id)}`;
          editLink.textContent = "Edit";
          actions.append(editLink);
          row.append(actions);
          tbody.append(row);
        });
      }

      if (search) search.addEventListener("input", render);
      if (courseFilter) courseFilter.addEventListener("change", render);
      render();
    } catch (error) {
      showNotice(`Could not load ${config.label}s and courses: ${error.message}`);
      if (count) count.textContent = "Unable to load records";
      tbody.replaceChildren();
      const row = document.createElement("tr");
      const empty = document.createElement("td");
      empty.colSpan = config.fields.length + 2;
      empty.className = "table-empty";
      empty.textContent = "Unable to load records.";
      row.append(empty);
      tbody.append(row);
    }
  }

  async function loadCourseOptions(select) {
    const courses = await request(`${apiBase}/courses`);
    if (!Array.isArray(courses)) throw new Error("The server returned an unexpected course list.");

    select.replaceChildren();
    if (courses.length === 0) {
      const option = document.createElement("option");
      option.disabled = true;
      option.textContent = "No courses available yet";
      select.append(option);
      select.disabled = true;
      return;
    }

    courses.forEach((course) => {
      const option = document.createElement("option");
      option.value = course._id;
      option.textContent = courseLabel(course);
      select.append(option);
    });
  }

  function setFormValues(form, record, fields) {
    fields.forEach((field) => {
      const input = form.elements.namedItem(field);
      if (!input) return;
      if (input.multiple) {
        const selectedIds = new Set((record[field] || []).map(String));
        Array.from(input.options).forEach((option) => {
          option.selected = selectedIds.has(option.value);
        });
      } else {
        input.value = record[field] == null ? "" : record[field];
      }
    });
  }

  function formValues(form, fields) {
    const values = {};
    fields.forEach((field) => {
      const input = form.elements.namedItem(field);
      if (!input) return;
      if (input.multiple) {
        values[field] = Array.from(input.selectedOptions, (option) => option.value);
      } else {
        values[field] = input.type === "number" ? Number(input.value) : input.value.trim();
      }
    });
    return values;
  }

  async function initializeForm(type, isEdit) {
    const config = recordTypes[type];
    const form = document.getElementById("recordForm");
    const id = new URLSearchParams(window.location.search).get("id");
    if (!config || !form) return;

    try {
      const courseSelect = form.elements.namedItem("courses");
      if (courseSelect) await loadCourseOptions(courseSelect);

      if (isEdit) {
        if (!id) {
          showNotice("No record ID was provided. Return to the list and choose a record to edit.");
          form.querySelector("button[type=submit]").disabled = true;
          return;
        }
        const record = await request(`${apiBase}/${config.endpoint}/${encodeURIComponent(id)}`);
        setFormValues(form, record, [...config.fields, "courses"]);
      }
    } catch (error) {
      showNotice(`Could not load ${config.label} or course data: ${error.message}`);
      form.querySelector("button[type=submit]").disabled = true;
      return;
    }

    form.addEventListener("submit", async (event) => {
      event.preventDefault();
      showNotice("");
      const submit = form.querySelector("button[type=submit]");
      submit.disabled = true;
      submit.textContent = isEdit ? "Saving..." : "Adding...";

      try {
        await request(`${apiBase}/${config.endpoint}${isEdit ? `/${encodeURIComponent(id)}` : ""}`, {
          method: isEdit ? "PATCH" : "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(formValues(form, [...config.fields, "courses"]))
        });
        window.location.href = `${config.endpoint}.html?success=${isEdit ? "updated" : "created"}`;
      } catch (error) {
        showNotice(`Could not ${isEdit ? "save" : "add"} ${config.label}: ${error.message}`);
        submit.disabled = false;
        submit.textContent = isEdit ? "Save changes" : `Add ${type}`;
      }
    });
  }

  async function loadCourses() {
    const tbody = document.getElementById("coursesTableBody");
    const count = document.getElementById("recordCount");
    const search = document.getElementById("searchInput");
    if (!tbody) return;

    try {
      const courses = await request(`${apiBase}/courses`);
      if (!Array.isArray(courses)) throw new Error("The server returned an unexpected response.");
      const success = new URLSearchParams(window.location.search).get("success");
      if (success === "created") showNotice("Course added successfully.", true);

      function render() {
        const query = search ? search.value.trim().toLowerCase() : "";
        const visibleCourses = courses.filter((course) =>
          `${course.courseCode} ${course.name} ${course.department}`.toLowerCase().includes(query)
        );
        tbody.replaceChildren();
        if (count) count.textContent = `${visibleCourses.length} ${visibleCourses.length === 1 ? "course" : "courses"}`;
        if (visibleCourses.length === 0) {
          const row = document.createElement("tr");
          const empty = document.createElement("td");
          empty.colSpan = 4;
          empty.className = "table-empty";
          empty.textContent = courses.length === 0 ? "No courses have been added yet." : "No courses match your search.";
          row.append(empty);
          tbody.append(row);
          return;
        }

        visibleCourses.forEach((course) => {
          const row = document.createElement("tr");
          row.append(cell(course.courseCode), cell(course.name), cell(course.department));
          const action = document.createElement("td");
          const link = document.createElement("a");
          link.className = "table-link";
          link.href = `course-details.html?id=${encodeURIComponent(course._id)}`;
          link.textContent = "View course";
          action.append(link);
          row.append(action);
          tbody.append(row);
        });
      }

      if (search) search.addEventListener("input", render);
      render();
    } catch (error) {
      showNotice(`Could not load courses: ${error.message}`);
      if (count) count.textContent = "Unable to load courses";
      tbody.replaceChildren();
      const row = document.createElement("tr");
      const empty = document.createElement("td");
      empty.colSpan = 4;
      empty.className = "table-empty";
      empty.textContent = "Unable to load courses.";
      row.append(empty);
      tbody.append(row);
    }
  }

  async function initializeCourseForm() {
    const form = document.getElementById("courseForm");
    if (!form) return;

    form.addEventListener("submit", async (event) => {
      event.preventDefault();
      showNotice("");
      const submit = form.querySelector("button[type=submit]");
      submit.disabled = true;
      submit.textContent = "Adding...";

      const values = {
        courseCode: form.elements.namedItem("courseCode").value.trim(),
        name: form.elements.namedItem("name").value.trim(),
        department: form.elements.namedItem("department").value.trim()
      };

      try {
        await request(`${apiBase}/courses`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(values)
        });
        window.location.href = "courses.html?success=created";
      } catch (error) {
        showNotice(`Could not add course: ${error.message}`);
        submit.disabled = false;
        submit.textContent = "Add course";
      }
    });
  }

  function renderRelatedRecords(tbody, records, fields, editPage, emptyMessage) {
    tbody.replaceChildren();
    if (records.length === 0) {
      const row = document.createElement("tr");
      const empty = document.createElement("td");
      empty.colSpan = fields.length + 1;
      empty.className = "table-empty";
      empty.textContent = emptyMessage;
      row.append(empty);
      tbody.append(row);
      return;
    }

    records.forEach((record) => {
      const row = document.createElement("tr");
      fields.forEach((field) => row.append(cell(record[field])));
      const action = document.createElement("td");
      const link = document.createElement("a");
      link.className = "table-link";
      link.href = `${editPage}?id=${encodeURIComponent(record._id)}`;
      link.textContent = "Edit";
      action.append(link);
      row.append(action);
      tbody.append(row);
    });
  }

  async function loadCourseDetails() {
    const id = new URLSearchParams(window.location.search).get("id");
    if (!id) {
      showNotice("No course ID was provided. Return to the course list and choose a course.");
      return;
    }

    try {
      const [course, students, faculty] = await Promise.all([
        request(`${apiBase}/courses/${encodeURIComponent(id)}`),
        request(`${apiBase}/students`),
        request(`${apiBase}/faculty`)
      ]);
      if (!Array.isArray(students) || !Array.isArray(faculty)) {
        throw new Error("The server returned an unexpected records response.");
      }

      document.getElementById("courseTitle").textContent = course.name;
      document.getElementById("courseMeta").textContent = `${course.courseCode} · ${course.department}`;
      const enrolledStudents = students.filter((student) =>
        (student.courses || []).some((courseId) => String(courseId) === id)
      );
      const assignedFaculty = faculty.filter((member) =>
        (member.courses || []).some((courseId) => String(courseId) === id)
      );
      document.getElementById("studentCount").textContent = `${enrolledStudents.length} enrolled`;
      document.getElementById("facultyCount").textContent = `${assignedFaculty.length} assigned`;
      renderRelatedRecords(
        document.getElementById("courseStudentsBody"),
        enrolledStudents,
        ["studentId", "name", "email", "department", "course"],
        "edit-student.html",
        "No students are enrolled in this course yet."
      );
      renderRelatedRecords(
        document.getElementById("courseFacultyBody"),
        assignedFaculty,
        ["employeeId", "name", "email", "department", "designation"],
        "edit-faculty.html",
        "No faculty are assigned to this course yet."
      );
    } catch (error) {
      showNotice(`Could not load course details: ${error.message}`);
    }
  }

  if (page === "students" || page === "faculty") {
    const success = new URLSearchParams(window.location.search).get("success");
    if (success === "created" || success === "updated") {
      const label = page === "students" ? "Student" : "Faculty member";
      showNotice(`${label} ${success === "created" ? "added" : "updated"} successfully.`, true);
    }
    loadList(page === "students" ? "student" : "faculty");
  } else if (page === "courses") {
    loadCourses();
  } else if (page === "add-course") {
    initializeCourseForm();
  } else if (page === "course-details") {
    loadCourseDetails();
  } else if (page === "add-student") {
    initializeForm("student", false);
  } else if (page === "add-faculty") {
    initializeForm("faculty", false);
  } else if (page === "edit-student") {
    initializeForm("student", true);
  } else if (page === "edit-faculty") {
    initializeForm("faculty", true);
  }
})();

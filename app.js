const STORAGE_KEY = "campusflow-students-v1";

const starterStudents = [
  { id: "STU-1001", name: "Olivia Bennett", email: "olivia.bennett@example.com", course: "Computer Science", year: "3rd Year", status: "Active" },
  { id: "STU-1002", name: "Ethan Parker", email: "ethan.parker@example.com", course: "Business Administration", year: "2nd Year", status: "Active" },
  { id: "STU-1003", name: "Amara Okafor", email: "amara.okafor@example.com", course: "Graphic Design", year: "4th Year", status: "Active" },
  { id: "STU-1004", name: "Noah Williams", email: "noah.williams@example.com", course: "Computer Science", year: "1st Year", status: "Inactive" },
  { id: "STU-1005", name: "Sofia Martinez", email: "sofia.martinez@example.com", course: "Psychology", year: "3rd Year", status: "Active" },
  { id: "STU-1006", name: "Liam Chen", email: "liam.chen@example.com", course: "Business Administration", year: "Graduate", status: "Active" },
];

const avatarColors = [
  ["#eff0df", "#59623c"],
  ["#e8ebd9", "#667046"],
  ["#f2eddb", "#727a4e"],
  ["#e9eadb", "#535d3b"],
  ["#f3eddf", "#788052"],
  ["#e8ebdc", "#626b45"],
];

const tableBody = document.querySelector("#studentTableBody");
const searchInput = document.querySelector("#searchInput");
const courseFilter = document.querySelector("#courseFilter");
const statusFilter = document.querySelector("#statusFilter");
const studentDialog = document.querySelector("#studentDialog");
const studentForm = document.querySelector("#studentForm");
const toast = document.querySelector("#toast");
let students = loadStudents();
let toastTimer;

function loadStudents() {
  const saved = localStorage.getItem(STORAGE_KEY);
  if (saved === null) {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(starterStudents));
    return [...starterStudents];
  }

  try {
    const records = JSON.parse(saved);
    if (!Array.isArray(records)) throw new TypeError("Student records must be a list.");
    return records;
  } catch (error) {
    console.error("Could not read saved student records:", error);
    window.setTimeout(() => showToast("Saved student data could not be read. Add a student to replace it.", true), 0);
    return [];
  }
}

function saveStudents() {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(students));
    return true;
  } catch (error) {
    console.error("Could not save student records:", error);
    showToast("Unable to save. Check your browser's local storage.", true);
    return false;
  }
}

function escapeHtml(value) {
  return String(value).replace(/[&<>"']/g, (character) => ({
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    '"': "&quot;",
    "'": "&#39;",
  })[character]);
}

function initials(name) {
  return name.trim().split(/\s+/).slice(0, 2).map((part) => part[0] || "").join("").toUpperCase();
}

function getAvatarColor(name) {
  const score = Array.from(name).reduce((total, character) => total + character.charCodeAt(0), 0);
  return avatarColors[score % avatarColors.length];
}

function updateSummary() {
  const active = students.filter((student) => student.status === "Active").length;
  const inactive = students.length - active;
  const programs = new Set(students.map((student) => student.course)).size;

  document.querySelector("#totalStudents").textContent = students.length;
  document.querySelector("#activeStudents").textContent = active;
  document.querySelector("#inactiveStudents").textContent = inactive;
  document.querySelector("#programCount").textContent = programs;
  document.querySelector("#navStudentCount").textContent = students.length;
  document.querySelector("#recordCount").textContent = `${students.length} ${students.length === 1 ? "record" : "records"}`;
}

function updateCourseOptions() {
  const selectedCourse = courseFilter.value;
  const courses = [...new Set(students.map((student) => student.course))].sort((a, b) => a.localeCompare(b));
  courseFilter.replaceChildren(new Option("All courses", ""));
  for (const course of courses) {
    courseFilter.add(new Option(course, course));
  }
  if (courses.includes(selectedCourse)) courseFilter.value = selectedCourse;
}

function renderStudents() {
  const query = searchInput.value.trim().toLocaleLowerCase();
  const selectedCourse = courseFilter.value;
  const selectedStatus = statusFilter.value;
  const filtered = students.filter((student) => {
    const searchable = `${student.name} ${student.id} ${student.email} ${student.course} ${student.year}`.toLocaleLowerCase();
    return searchable.includes(query)
      && (!selectedCourse || student.course === selectedCourse)
      && (!selectedStatus || student.status === selectedStatus);
  });

  tableBody.replaceChildren();
  for (const student of filtered) {
    const row = document.createElement("tr");
    const [background, foreground] = getAvatarColor(student.name);
    const statusClass = student.status === "Active" ? "status-active" : "status-inactive";
    row.innerHTML = `
      <td>
        <div class="student-cell">
          <span class="student-avatar" style="color:${foreground};background:${background}">${escapeHtml(initials(student.name))}</span>
          <span class="student-copy">
            <strong>${escapeHtml(student.name)}</strong>
            <span>${escapeHtml(student.email)}</span>
          </span>
        </div>
      </td>
      <td><span class="student-id">${escapeHtml(student.id)}</span></td>
      <td>${escapeHtml(student.course)}</td>
      <td>${escapeHtml(student.year)}</td>
      <td><span class="status-pill ${statusClass}">${escapeHtml(student.status)}</span></td>
      <td>
        <div class="row-actions">
          <button class="icon-button edit-button" type="button" aria-label="Edit ${escapeHtml(student.name)}" title="Edit student" data-action="edit" data-id="${escapeHtml(student.id)}">
            <svg viewBox="0 0 24 24" aria-hidden="true"><path d="m14 5 5 5M4 20l4.2-.9L19 8.3 15.7 5 4.9 15.8 4 20Z" /></svg>
          </button>
          <button class="icon-button delete-button" type="button" aria-label="Delete ${escapeHtml(student.name)}" title="Delete student" data-action="delete" data-id="${escapeHtml(student.id)}">
            <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 7h16M9 7V4h6v3m3 0-.8 13H6.8L6 7m4 4v5m4-5v5" /></svg>
          </button>
        </div>
      </td>`;
    tableBody.append(row);
  }

  const noResults = filtered.length === 0;
  document.querySelector("#emptyState").hidden = !noResults;
  document.querySelector("#showingCount").textContent =
    `Showing ${filtered.length} of ${students.length} ${students.length === 1 ? "student" : "students"}`;
  updateSummary();
  updateCourseOptions();
}

function showToast(message, isError = false) {
  window.clearTimeout(toastTimer);
  toast.textContent = message;
  toast.classList.toggle("error", isError);
  toast.classList.add("visible");
  toastTimer = window.setTimeout(() => toast.classList.remove("visible"), 2800);
}

function clearValidation() {
  for (const field of studentForm.querySelectorAll("input, select")) {
    field.removeAttribute("aria-invalid");
  }
  for (const error of studentForm.querySelectorAll(".field-error")) {
    error.textContent = "";
  }
}

function validateForm() {
  clearValidation();
  const fields = [
    ["studentName", "nameError", "Please enter the student's name."],
    ["studentEmail", "emailError", "Enter a valid email address."],
    ["studentCourse", "courseError", "Please enter a course."],
    ["studentYear", "yearError", "Please select a year of study."],
  ];
  let firstInvalid;

  for (const [fieldId, errorId, message] of fields) {
    const field = document.getElementById(fieldId);
    if (!field.checkValidity()) {
      field.setAttribute("aria-invalid", "true");
      document.getElementById(errorId).textContent = message;
      firstInvalid ||= field;
    }
  }
  if (firstInvalid) firstInvalid.focus();
  return !firstInvalid;
}

function openDialog(student) {
  studentForm.reset();
  clearValidation();
  const editing = Boolean(student);
  document.querySelector("#dialogTitle").textContent = editing ? "Edit student" : "Add a student";
  document.querySelector("#saveStudentButton").textContent = editing ? "Save changes" : "Save student";
  document.querySelector("#studentRecordId").value = editing ? student.id : "";

  if (editing) {
    document.querySelector("#studentName").value = student.name;
    document.querySelector("#studentEmail").value = student.email;
    document.querySelector("#studentCourse").value = student.course;
    document.querySelector("#studentYear").value = student.year;
    document.querySelector("#studentStatus").value = student.status;
  }

  studentDialog.showModal();
  document.querySelector("#studentName").focus();
}

function nextStudentId() {
  const largestId = students.reduce((largest, student) => {
    const match = /^STU-(\d+)$/.exec(student.id);
    return match ? Math.max(largest, Number(match[1])) : largest;
  }, 1000);
  return `STU-${largestId + 1}`;
}

document.querySelector("#addStudentButton").addEventListener("click", () => openDialog());
document.querySelector("#emptyAddButton").addEventListener("click", () => openDialog());
for (const button of document.querySelectorAll(".close-dialog")) {
  button.addEventListener("click", () => studentDialog.close());
}

studentDialog.addEventListener("click", (event) => {
  if (event.target === studentDialog) studentDialog.close();
});

studentForm.addEventListener("submit", (event) => {
  event.preventDefault();
  if (!validateForm()) return;

  const recordId = document.querySelector("#studentRecordId").value;
  const existingIndex = students.findIndex((student) => student.id === recordId);
  const record = {
    id: recordId || nextStudentId(),
    name: document.querySelector("#studentName").value.trim(),
    email: document.querySelector("#studentEmail").value.trim(),
    course: document.querySelector("#studentCourse").value.trim(),
    year: document.querySelector("#studentYear").value,
    status: document.querySelector("#studentStatus").value,
  };

  if (existingIndex >= 0) {
    students[existingIndex] = record;
  } else {
    students.unshift(record);
  }
  if (!saveStudents()) return;

  studentDialog.close();
  renderStudents();
  showToast(existingIndex >= 0 ? "Student details updated." : "Student added successfully.");
});

tableBody.addEventListener("click", (event) => {
  const button = event.target.closest("button[data-action]");
  if (!button) return;

  const student = students.find((item) => item.id === button.dataset.id);
  if (!student) return;
  if (button.dataset.action === "edit") {
    openDialog(student);
    return;
  }

  if (window.confirm(`Delete ${student.name} from the student list?`)) {
    students = students.filter((item) => item.id !== student.id);
    if (saveStudents()) {
      renderStudents();
      showToast("Student deleted.");
    }
  }
});

searchInput.addEventListener("input", renderStudents);
courseFilter.addEventListener("change", renderStudents);
statusFilter.addEventListener("change", renderStudents);
document.addEventListener("keydown", (event) => {
  if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "k") {
    event.preventDefault();
    searchInput.focus();
  }
});

document.querySelector("#todayLabel").textContent = new Intl.DateTimeFormat(undefined, {
  weekday: "short",
  month: "short",
  day: "numeric",
}).format(new Date());

renderStudents();

/* app.js - Full Student Portal (frontend-only, localStorage) */

/* -------------------------
 Static admin credentials
 ------------------------- */
const ADMIN_ACCOUNT = { id: 'admin', password: 'admin123', role: 'admin', name: 'Administrator' };

/* -------------------------
 Data keys in localStorage
 ------------------------- */
const LS = {
 STUDENTS: 'sis_students_v1',   // array of student objects
 COURSES: 'sis_courses_v1',    // { courseName: [subjects...] }
 CURRENT: 'sis_current_v1'    // current user { id, role, name }
};

/* -------------------------
 Default initial data
 ------------------------- */
const defaultCourses = {
 BSIT: ['Mathematics', 'Programming', 'Networking', 'Operating Systems'],
 Nursing: ['Anatomy', 'Physiology', 'Pharmacology'],
 Criminology: ['Criminal Law', 'Forensics', 'Investigation'],
 BSCS: ['Data Structures', 'Algorithms', 'Databases'],
 Accounting: ['Financial Accounting', 'Cost Accounting', 'Taxation'],
 Other: ['General Subject']
};

/* -------------------------
 Helpers: storage & current user
 ------------------------- */
function getStudents() {
 return JSON.parse(localStorage.getItem(LS.STUDENTS) || '[]');
}
function saveStudents(arr) {
 localStorage.setItem(LS.STUDENTS, JSON.stringify(arr));
}
function getCourses() {
 return JSON.parse(localStorage.getItem(LS.COURSES) || JSON.stringify(defaultCourses));
}
function saveCourses(obj) {
 localStorage.setItem(LS.COURSES, JSON.stringify(obj));
}
function setCurrent(user) {
 localStorage.setItem(LS.CURRENT, JSON.stringify(user));
}
function getCurrent() {
 return JSON.parse(localStorage.getItem(LS.CURRENT) || 'null');
}
function clearCurrent() {
 localStorage.removeItem(LS.CURRENT);
}

/* -------------------------
 Utility: find student index by id
 ------------------------- */
function findStudentIndexById(id) {
 const s = getStudents();
 return s.findIndex(x => x.id === id);
}

/* -------------------------
 AUTH: login & signup handlers
 ------------------------- */
function handleLogin(event) {
 event.preventDefault();
 const id = document.getElementById('loginID').value.trim();
 const pass = document.getElementById('loginPass').value;

 if (!id || !pass) return alert('Enter ID and password.');

 // admin check
 if (id === ADMIN_ACCOUNT.id && pass === ADMIN_ACCOUNT.password) {
  setCurrent({ id: ADMIN_ACCOUNT.id, role: 'admin', name: ADMIN_ACCOUNT.name });
  window.location = 'dashboard.html';
  return;
 }

 // student login: student objects store { id, password, name, age, course, section, pic, grades: {subject:grade} }
 const students = getStudents();
 const student = students.find(s => s.id === id && s.password === pass);
 if (!student) return alert('Invalid ID or password.');

 setCurrent({ id: student.id, role: 'student', name: student.name || student.id });
 window.location = 'dashboard.html';
}

function handleSignup(event) {
 event.preventDefault();
 const id = document.getElementById('suID').value.trim();
 const pass = document.getElementById('suPass').value;

 if (!id || !pass) return alert('Fill both fields.');
 if (id === ADMIN_ACCOUNT.id) return alert('Cannot use admin ID.');

 const students = getStudents();
 if (students.some(s => s.id === id)) return alert('ID already registered.');

 // new student skeleton: admin will fill full profile later (student can also edit some fields)
 students.push({
  id,
  password: pass,
  name: '',
  age: '',
  course: '',
  section: '',
  pic: '',
  grades: {} // subject -> grade
 });
 saveStudents(students);
 alert('Account created. Ask admin to complete profile (or update your profile in Account tab).');
 window.location = 'index.html';
}

/* -------------------------
 Logout
 ------------------------- */
function logout() {
 clearCurrent();
 window.location = 'index.html';
}

/* -------------------------
 Dashboard init (role-based) - MODIFIED FOR MULTI-PAGE
 ------------------------- */
function initDashboard() {
 const current = getCurrent();
 if (!current) {
  window.location = 'index.html';
  return;
 }

 // init data stores if missing (only run once)
 if (!localStorage.getItem(LS.COURSES)) saveCourses(defaultCourses);
 if (!localStorage.getItem(LS.STUDENTS)) saveStudents([]);

 // show role-based UI sections
 const navUserNameEl = document.getElementById('navUserName');
 if (navUserNameEl) navUserNameEl.innerText = current.name || current.id;

 if (current.role === 'admin') {
  document.body.classList.add('role-admin');
  document.body.classList.remove('role-student');
 } else {
  document.body.classList.add('role-student');
  document.body.classList.remove('role-admin');
 }
}

/* -------------------------
 Dashboard Overview (greeting + summary)
 ------------------------- */
function renderDashboardOverview() {
 const current = getCurrent();
 const dashEl = document.getElementById('dashboardInfo');
 if (!dashEl) return;
 
 const courses = getCourses();
 const students = getStudents();

 if (current.role === 'admin') {
  // build courses summary
  const counts = Object.keys(courses).map(c => {
   const ct = students.filter(s => s.course === c).length;
   return `<li>${c}: ${ct}</li>`;
  }).join('');
  dashEl.innerHTML = `
   <h3>Welcome, ${current.name}</h3>
   <p>Total students: <strong>${students.length}</strong></p>
   <p>Courses breakdown:</p><ul>${counts}</ul>
   <p>Use the left menu to manage courses, subjects, students, and grades.</p>
  `;
 } else {
  const me = students.find(s => s.id === current.id) || {};
  const classmates = students.filter(s => s.section && s.section === me.section && s.id !== me.id).length;
  dashEl.innerHTML = `
   <h3>Welcome, ${current.name}</h3>
   <p>Course: <strong>${me.course || 'Not assigned'}</strong></p>
   <p>Section: <strong>${me.section || 'Not assigned'}</strong></p>
   <p>Classmates in section: <strong>${classmates}</strong></p>
   <p>View your grades in Account → Grades.</p>
  `;
 }
}

/* -------------------------
 COURSES & SUBJECTS (Admin)
 - renderCoursesList: admin view for manage courses & subjects
 - addCourse, deleteCourse, addSubject, removeSubject
 ------------------------- */
function renderCoursesList() {
 const courses = getCourses();
 const container = document.getElementById('coursesContainer');
 if (!container) return;

 container.innerHTML = '';
 Object.keys(courses).forEach(course => {
  const subjects = courses[course];
  const div = document.createElement('div');
  div.className = 'course-card';
  div.innerHTML = `
   <div class="course-header">
    <strong>${course}</strong>
    <div class="course-actions">
     <button class="btn-secondary" onclick="promptAddSubject('${course}')">+ Subject</button>
     <button class="delete-btn" onclick="deleteCourse('${course}')">Delete Course</button>
    </div>
    </div>
   <div class="subject-list">${subjects.map(s => `<div class="subject-item">${s} <button class="delete-btn small" onclick="removeSubject('${course}','${s}')">x</button></div>`).join('')}</div>
  `;
  container.appendChild(div);
 });

 // course creation input
 const addEl = document.getElementById('addCourseInput');
 if (addEl) addEl.value = '';
}

function addCourse() {
 const name = (document.getElementById('addCourseInput').value || '').trim();
 if (!name) return alert('Enter course name.');
 const courses = getCourses();
 if (courses[name]) return alert('Course already exists.');
 courses[name] = [];
 saveCourses(courses);
 renderCoursesList();
 renderCourseOptions(); // update course dropdowns
 alert('Course added.');
}
function deleteCourse(course) {
 if (!confirm(`Delete course "${course}" and all its subjects?`)) return;
 const courses = getCourses();
 delete courses[course];
 saveCourses(courses);
 renderCoursesList();
 renderCourseOptions();
 alert('Course deleted.');
}
function promptAddSubject(course) {
 const subj = prompt(`Enter new subject name for ${course}:`).trim();
 if (!subj) return;
 addSubject(course, subj);
}
function addSubject(course, subject) {
 const courses = getCourses();
 if (!courses[course]) courses[course] = [];
 if (courses[course].includes(subject)) return alert('Subject already exists in this course.');
 courses[course].push(subject);
 saveCourses(courses);
 renderCoursesList();
 renderCourseOptions();
 alert('Subject added.');
}
function removeSubject(course, subject) {
 if (!confirm(`Remove subject "${subject}" from ${course}?`)) return;
 const courses = getCourses();
 if (!courses[course]) return;
 courses[course] = courses[course].filter(s => s !== subject);
 saveCourses(courses);
 renderCoursesList();
 renderCourseOptions();
 alert('Subject removed.');
}

/* -------------------------
 COURSE DROPDOWNS (update in forms)
 ------------------------- */
function renderCourseOptions() {
 const courses = getCourses();
 const selectEls = document.querySelectorAll('.course-select');
 selectEls.forEach(sel => {
  const old = sel.value;
  sel.innerHTML = `<option value="">-- Select Course --</option>${Object.keys(courses).map(c => `<option value="${c}">${c}</option>`).join('')}`;
  if (old) sel.value = old;
 });
 // Also update subjects list display in account if needed
 populateAccountGradesPreview();
}

/* -------------------------
 STUDENTS CRUD (Admin)
 - renderStudentsTable
 - open Add/Edit modal
 - saveStudentFromModal
 - deleteStudent
 ------------------------- */
function renderStudentsTable() {
  const tbody = document.getElementById('studentTable');
  if (!tbody) return;
  tbody.innerHTML = '';
  
  const current = getCurrent(); 
  const students = getStudents(); 

  const me = students.find(s => s.id === current.id);
  const mySection = me ? me.section : null;

  const visible = current.role === 'admin' 
    ? students 
    : students.filter(s => s.section && mySection && s.section === mySection);

  if (visible.length === 0) {
    document.getElementById('emptyState').style.display = 'block';
    return;
  } else {
    document.getElementById('emptyState').style.display = 'none';
  }

  visible.forEach((s) => {
    const tr = document.createElement('tr');
    const pic = s.pic || 'https://via.placeholder.com/60';
    
    const adminButtons = `
      <button class="btn-primary" onclick="openEditStudentModal('${s.id}')">Edit</button>
      <button class="btn-secondary" onclick="openViewStudentModal('${s.id}')">View</button>
      <button class="btn-grades" onclick="openGradesModal('${s.id}')">Grades</button>
      <button class="delete-btn" onclick="deleteStudent('${s.id}')">Delete</button>
    `;

    const studentButtons = `
      <button class="btn-secondary" onclick="openViewStudentModal('${s.id}')">View</button>
    `;

    tr.innerHTML = `
      <td><img src="${pic}" alt="pic"></td>
      <td>${s.id}</td>
      <td><strong>${s.name || '—'}</strong></td>
      <td>${s.age || '—'}</td>
      <td>${s.course || '—'} <span style="color:var(--text-light)">/</span> ${s.section || '—'}</td>
      <td>
        <div class="actions">
          ${current.role === 'admin' ? adminButtons : studentButtons}
        </div>
      </td>
    `;
    tbody.appendChild(tr);
  });
}

function openAddStudentModal() {
 const modal = document.getElementById('studentModal');
 if (!modal) return;
 modal.dataset.editId = ''; // new
 document.getElementById('modalStudentTitle').innerText = 'Add Student';
 document.getElementById('modalStudentID').value = '';
 document.getElementById('modalStudentPass').value = '';
 document.getElementById('modalStudentName').value = '';
 document.getElementById('modalStudentAge').value = '';
 document.getElementById('modalStudentCourse').value = '';
 document.getElementById('modalStudentSection').value = '';
 document.getElementById('modalPicPreview').src = '';
 renderCourseOptions(); // ensure options exist
 modal.classList.remove('hidden');
}

function openEditStudentModal(id) {
 const students = getStudents();
 const idx = students.findIndex(s => s.id === id);
 if (idx === -1) return alert('Student not found.');
 const s = students[idx];
 const modal = document.getElementById('studentModal');
 if (!modal) return;
 modal.dataset.editId = s.id;
 document.getElementById('modalStudentTitle').innerText = `Edit: ${s.id}`;
 document.getElementById('modalStudentID').value = s.id;
 document.getElementById('modalStudentPass').value = s.password || '';
 document.getElementById('modalStudentName').value = s.name || '';
 document.getElementById('modalStudentAge').value = s.age || '';
 document.getElementById('modalStudentCourse').value = s.course || '';
 document.getElementById('modalStudentSection').value = s.section || '';
 document.getElementById('modalPicPreview').src = s.pic || '';
 renderCourseOptions();
 modal.classList.remove('hidden');
}

function closeStudentModal() {
 const modal = document.getElementById('studentModal');
 if (modal) modal.classList.add('hidden');
}

// save from student modal
function saveStudentFromModal(ev) {
 ev.preventDefault();
 const modal = document.getElementById('studentModal');
 if (!modal) return;
 const editId = modal.dataset.editId;
 const id = document.getElementById('modalStudentID').value.trim();
 const password = document.getElementById('modalStudentPass').value;
 const name = document.getElementById('modalStudentName').value.trim();
 const age = document.getElementById('modalStudentAge').value.trim();
 const course = document.getElementById('modalStudentCourse').value;
 const section = document.getElementById('modalStudentSection').value.trim();
 const picInput = document.getElementById('modalStudentPic');

 if (!id || !password || !name || !age || !course || !section) return alert('Fill all fields.');

 const doSave = (picData) => {
  const students = getStudents();
  if (editId) {
   // editing existing - find by editId, allow changing id if unique
   const idx = students.findIndex(s => s.id === editId);
   if (idx === -1) return alert('Original student not found.');
   // if id changed, ensure uniqueness
   if (id !== editId && students.some(s => s.id === id)) return alert('New ID already in use.');
   students[idx] = { ...students[idx], id, password, name, age, course, section, pic: picData, grades: students[idx].grades || {} };
  } else {
   // creating new
   if (students.some(s => s.id === id)) return alert('ID already exists.');
   students.push({ id, password, name, age, course, section, pic: picData || '', grades: {} });
  }
  saveStudents(students);
  closeStudentModal();
  if (document.getElementById('studentTable')) renderStudentsTable();
  if (document.getElementById('dashboardInfo')) renderDashboardOverview();
  alert('Student saved.');
 };

 if (picInput && picInput.files && picInput.files[0]) {
  const reader = new FileReader();
  reader.onload = e => doSave(e.target.result);
  reader.readAsDataURL(picInput.files[0]);
 } else {
  const existingPic = (editId) ? (getStudents().find(s => s.id === editId)?.pic || '') : '';
  doSave(existingPic);
 }
}

function deleteStudent(id) {
 if (!confirm('Delete student ' + id + ' ?')) return;
 let students = getStudents();
 students = students.filter(s => s.id !== id);
 saveStudents(students);
 if (document.getElementById('studentTable')) renderStudentsTable();
 if (document.getElementById('dashboardInfo')) renderDashboardOverview();
}

/* -------------------------
 VIEW STUDENT modal (admin sees editable grades, student sees own grades)
 ------------------------- */
function openViewStudentModal(id) {
 const students = getStudents();
 const s = students.find(x => x.id === id);
 if (!s) return alert('Not found');
 const cur = getCurrent();
 const modal = document.getElementById('viewModal');
 if (!modal) return; 

 modal.dataset.studentId = id;
 document.getElementById('viewPicModal').src = s.pic || 'https://via.placeholder.com/100';
 document.getElementById('viewNameModal').innerText = s.name || '—';
 document.getElementById('viewIDModal').innerText = s.id;
 document.getElementById('viewAgeModal').innerText = s.age || '—';
 document.getElementById('viewCourseModal').innerText = `${s.course || '—'} / ${s.section || '—'}`;
 // grades area
 const gradesArea = document.getElementById('viewGradesArea');
 gradesArea.innerHTML = '';
 const courses = getCourses();
 const subjects = courses[s.course] || [];
 subjects.forEach(sub => {
  const val = s.grades && s.grades[sub] ? s.grades[sub] : '';
  if (cur.role === 'admin') {
   const div = document.createElement('div');
   div.className = 'grade-row';
   div.innerHTML = `<label>${sub}</label><input value="${val}" onchange="setGrade('${id}','${sub}', this.value)">`;
   gradesArea.appendChild(div);
  } else {
   // student -> only if same id
   if (cur.id === s.id) {
    const p = document.createElement('p');
    p.innerText = `${sub}: ${val}`;
    gradesArea.appendChild(p);
   }
  }
 });

 modal.classList.remove('hidden');
}
function closeViewModal() { 
  const modal = document.getElementById('viewModal');
  if (modal) modal.classList.add('hidden'); 
}

function setGrade(studentId, subject, value) {
 const students = getStudents();
 const idx = students.findIndex(s => s.id === studentId);
 if (idx === -1) return;
 students[idx].grades = students[idx].grades || {};
 students[idx].grades[subject] = value;
 saveStudents(students);
 // if current user is that student, update account view
 const cur = getCurrent();
 if (cur && cur.id === studentId) populateAccountSection();
}

/* -------------------------
 MANAGE GRADES modal (Admin)
 - openGradesModal(studentId): show subjects and inputs
 ------------------------- */
function openGradesModal(studentId) {
 const s = getStudents().find(x => x.id === studentId);
 if (!s) return alert('Student not found');
 const modal = document.getElementById('gradesModal');
 if (!modal) return; 

 document.getElementById('gradesModalTitle').innerText = `Grades - ${s.id} (${s.name || ''})`;
 modal.dataset.studentId = studentId;
 const area = document.getElementById('gradesModalBody');
 area.innerHTML = '';
 const courses = getCourses();
 const subjects = courses[s.course] || [];
 if (subjects.length === 0) area.innerText = 'No subjects for this course.';
 else subjects.forEach(sub => {
  const val = s.grades && s.grades[sub] ? s.grades[sub] : '';
  const div = document.createElement('div');
  div.className = 'grade-row';
  div.innerHTML = `<label>${sub}</label><input value="${val}" id="grade_${sub}">`;
  area.appendChild(div);
 });
 modal.classList.remove('hidden');
}
function saveGradesForModal(ev) {
 ev.preventDefault();
 const studentId = document.getElementById('gradesModal')?.dataset.studentId;
 if (!studentId) return;
 const students = getStudents();
 const idx = students.findIndex(s => s.id === studentId);
 if (idx === -1) return alert('Student not found');
 const s = students[idx];
 const courses = getCourses();
 const subjects = courses[s.course] || [];
 s.grades = s.grades || {};
 subjects.forEach(sub => {
  const input = document.getElementById('grade_' + sub);
  if (input) s.grades[sub] = input.value.trim();
 });
 students[idx] = s;
 saveStudents(students);
 document.getElementById('gradesModal').classList.add('hidden');
 alert('Grades saved.');
}

/* -------------------------
 ACCOUNT section (student can edit some fields)
 - populateAccountSection() : build HTML with editable fields for student
 ------------------------- */
function populateAccountSection() {
 const cur = getCurrent();
 const area = document.getElementById('accountInfo');
 if (!area) return;
 if (cur.role === 'admin') {
  area.innerHTML = `<p>Admin account: ${cur.name}</p><p>Use Students tab to manage students and grades.</p>`;
  return;
 }
 const students = getStudents();
 const me = students.find(s => s.id === cur.id) || { id: cur.id, name: '', age: '', course: '', section: '', pic: '', grades: {} };
 // build form
 renderCourseOptions(); // ensure dropdown options
 area.innerHTML = `
  <div class="account-top">
   <img id="accPicPreview" src="${me.pic || 'https://via.placeholder.com/100'}" alt="pic">
   <div>
    <p><strong>ID:</strong> ${me.id}</p>
    <label>Name</label><input id="accName" value="${me.name || ''}">
    <label>Age</label><input id="accAge" type="number" value="${me.age || ''}">
    <label>Course</label><select id="accCourse" class="course-select"></select>
    <label>Section</label><input id="accSection" value="${me.section || ''}">
    <label>Profile Picture</label><input id="accPicFile" type="file" accept="image/*">
    <div style="margin-top:8px;">
     <button class="btn-primary" onclick="saveAccountInfo()">Save</button>
    </div>
   </div>
  </div>
  <div id="accountGradesArea"><h4>Your Grades</h4></div>
 `;
 // set course select value and populate grades
 const accCourseSelect = document.getElementById('accCourse');
 if (accCourseSelect) accCourseSelect.value = me.course || '';
 
 populateAccountGradesPreview();
 // handle picture preview
 const picFile = document.getElementById('accPicFile');
 if (picFile) {
  picFile.onchange = (e) => {
   const f = e.target.files[0];
   if (!f) return;
   const r = new FileReader();
   r.onload = ev => document.getElementById('accPicPreview').src = ev.target.result;
   r.readAsDataURL(f);
  };
 }
}

function populateAccountGradesPreview() {
 const cur = getCurrent();
 const students = getStudents();
 const me = students.find(s => s.id === cur.id) || {};
 const area = document.getElementById('accountGradesArea');
 if (!area) return;
 area.innerHTML = '<h4>Your Grades</h4>';
 const courses = getCourses();
 const subjects = courses[me.course] || [];
 if (subjects.length === 0) area.innerHTML += '<p>No subjects assigned for your course yet.</p>';
 else {
  const list = document.createElement('div');
  subjects.forEach(sub => {
   const g = me.grades && me.grades[sub] ? me.grades[sub] : '';
   const p = document.createElement('p');
   p.innerText = `${sub}: ${g}`;
   list.appendChild(p);
  });
  area.appendChild(list);
 }
}

function saveAccountInfo() {
 const cur = getCurrent();
 if (!cur || cur.role !== 'student') return alert('Not authorized');
 const students = getStudents();
 const idx = students.findIndex(s => s.id === cur.id);
 if (idx === -1) return alert('Student not found');
 const name = document.getElementById('accName')?.value.trim();
 const age = document.getElementById('accAge')?.value.trim();
 const course = document.getElementById('accCourse')?.value;
 const section = document.getElementById('accSection')?.value.trim();
 const picFile = document.getElementById('accPicFile')?.files[0];

 if (!name || !age || !course || !section) return alert('Please fill out all required profile fields.');

 const applySave = picData => {
  students[idx].name = name;
  students[idx].age = age;
  students[idx].course = course;
  students[idx].section = section;
  if (picData) students[idx].pic = picData;
  saveStudents(students);
  alert('Profile saved.');
  // update current name
  setCurrent({ id: cur.id, role: 'student', name });
  if (document.getElementById('dashboardInfo')) renderDashboardOverview();
  populateAccountSection();
  if (document.getElementById('studentTable')) renderStudentsTable();
 };

 if (picFile) {
  const r = new FileReader();
  r.onload = e => applySave(e.target.result);
  r.readAsDataURL(picFile);
 } else applySave();
}

/* -------------------------
 SEARCH / FILTER attach
 ------------------------- */
function attachSearchHandler() {
 const searchInput = document.getElementById('searchStudent');
 if (!searchInput) return;
 searchInput.oninput = () => {
  const q = searchInput.value.trim().toLowerCase();
  const current = getCurrent();
  const students = getStudents();

  // *** FIX: Student Section Filtering ***
  const me = students.find(s => s.id === current.id);
  const mySection = me ? me.section : null;

  // Determine the base visible list before searching
  const visible = current.role === 'admin' 
   ? students 
   : students.filter(s => s.section && mySection && s.section === mySection);

  const filtered = visible.filter(s =>
   s.id.toLowerCase().includes(q) ||
   (s.name || '').toLowerCase().includes(q) ||
   (s.course || '').toLowerCase().includes(q) ||
   (s.section || '').toLowerCase().includes(q)
  );
  const tbody = document.getElementById('studentTable'); tbody.innerHTML = '';
  filtered.forEach(s => {
   const tr = document.createElement('tr');
   tr.innerHTML = `
    <td><img src="${s.pic || 'https://via.placeholder.com/60'}" alt="pic"></td>
    <td>${s.id}</td>
    <td>${s.name || '—'}</td>
    <td>${s.age || '—'}</td>
    <td>${s.course || '—' } / ${s.section || '—'}</td>
    <td class="actions">
     ${current.role === 'admin' ? `<button class="btn-primary" onclick="openEditStudentModal('${s.id}')">Edit</button>
      <button class="btn-secondary" onclick="openViewStudentModal('${s.id}')">View</button>
      <button class="delete-btn" onclick="deleteStudent('${s.id}')">Delete</button>
      <button class="btn-secondary" onclick="openGradesModal('${s.id}')">Grades</button>` :
     `<button class="btn-secondary" onclick="openViewStudentModal('${s.id}')">View</button>`}
    </td>
   `;
   tbody.appendChild(tr);
  });
 };
}

/* -------------------------
 Utility: close any modal via overlay or close buttons
 ------------------------- */
function closeModalById(id) {
 const modal = document.getElementById(id);
 if (modal) modal.classList.add('hidden');
}

/* -------------------------
 Attach events for forms when page loads
 ------------------------- */
document.addEventListener('DOMContentLoaded', () => {
 // Login page form
 const loginForm = document.getElementById('loginForm');
 if (loginForm) loginForm.addEventListener('submit', handleLogin);

 // Signup page form
 const signupForm = document.getElementById('signupForm');
 if (signupForm) signupForm.addEventListener('submit', handleSignup);

 // Common actions on all logged-in pages (dashboard.html, students.html, etc.)
 const isPortalPage = !window.location.pathname.endsWith('index.html') && !window.location.pathname.endsWith('signup.html');
 
 if (isPortalPage) {
  // Initialize the UI (checks auth, sets username, sets role classes)
  initDashboard();

  // Attach logout button listener
  document.getElementById('logoutBtn')?.addEventListener('click', logout);

  // Attach universal form/button handlers (will only fire if the element exists on the current page)
  document.getElementById('gradesModalForm')?.addEventListener('submit', saveGradesForModal);
  document.getElementById('studentModalForm')?.addEventListener('submit', saveStudentFromModal);
  document.getElementById('btnAddCourse')?.addEventListener('click', addCourse);

  // Attach modal close handlers
  document.getElementById('btnCloseViewModal')?.addEventListener('click', closeViewModal);
  document.getElementById('btnCloseGradesModal')?.addEventListener('click', () => closeModalById('gradesModal'));
  document.getElementById('btnCloseStudentModal')?.addEventListener('click', () => closeModalById('studentModal'));
 }
});

/* =========================================================
   MediCare - Hospital Management System
   Main Application JavaScript
   ========================================================= */


/* =========================
   1. DOM HELPERS
   ========================= */

const $ = (selector) => document.querySelector(selector);

const $$ = (selector) => [...document.querySelectorAll(selector)];


/* =========================
   2. APPLICATION STATE
   ========================= */

const state = {
    demo: false,
    patients: [],
    doctors: [],
    appointments: [],
    dialogType: "",
    editingId: null
};


/* =========================
   3. FORM FIELD CONFIGURATION
   ========================= */

const fields = {
    patients: [
        {
            key: "name",
            label: "Full name",
            required: true
        },
        {
            key: "email",
            label: "Email / username",
            type: "email",
            required: true
        },
        {
            key: "password",
            label: "Initial password",
            type: "password",
            required: true
        },
        {
            key: "gender",
            label: "Gender (UI only)",
            type: "select",
            options: ["Male", "Female", "Other"]
        },
        {
            key: "dateOfBirth",
            label: "Date of birth (UI only)",
            type: "date"
        }
    ],

    doctors: [
        {
            key: "userId",
            label: "Existing User ID",
            type: "number",
            required: true
        },
        {
            key: "name",
            label: "Doctor name",
            required: true
        },
        {
            key: "specialization",
            label: "Specialization",
            required: true
        }
    ],

    appointments: [
        {
            key: "patientId",
            label: "Patient ID",
            type: "number",
            required: true
        },
        {
            key: "doctorId",
            label: "Doctor ID",
            type: "number",
            required: true
        },
        {
            key: "appointmentDate",
            label: "Date",
            type: "date",
            required: true
        },
        {
            key: "appointmentTime",
            label: "Time",
            type: "time",
            required: true
        },
        {
            key: "reason",
            label: "Reason for visit",
            wide: true
        }
    ]
};


/* =========================
   4. DEMO DATA
   Demo mode does not use the database.
   ========================= */

const demoData = {
    patients: [
        {
            id: 1,
            name: "Rahul Sharma",
            email: "rahul@example.com",
            phone: "9876543210",
            gender: "Male"
        },
        {
            id: 2,
            name: "Sneha Verma",
            email: "sneha@example.com",
            phone: "9876501234",
            gender: "Female"
        },
        {
            id: 3,
            name: "Amit Yadav",
            email: "amit@example.com",
            phone: "9876512345",
            gender: "Male"
        }
    ],

    doctors: [
        {
            id: 1,
            name: "Dr. Priya Singh",
            specialization: "General Physician",
            email: "priya@medicare.com",
            phone: "9876000001"
        },
        {
            id: 2,
            name: "Dr. Amit Kumar",
            specialization: "Cardiologist",
            email: "amit@medicare.com",
            phone: "9876000002"
        },
        {
            id: 3,
            name: "Dr. Neha Sharma",
            specialization: "Dermatologist",
            email: "neha@medicare.com",
            phone: "9876000003"
        }
    ],

    appointments: [
        {
            id: 1,
            patientId: 1,
            patientName: "Rahul Sharma",
            doctorId: 1,
            doctorName: "Dr. Priya Singh",
            appointmentDate: new Date().toISOString().slice(0, 10),
            appointmentTime: "10:00",
            reason: "Routine check-up",
            status: "Confirmed"
        },
        {
            id: 2,
            patientId: 2,
            patientName: "Sneha Verma",
            doctorId: 2,
            doctorName: "Dr. Amit Kumar",
            appointmentDate: new Date().toISOString().slice(0, 10),
            appointmentTime: "11:30",
            reason: "Consultation",
            status: "Pending"
        },
        {
            id: 3,
            patientId: 3,
            patientName: "Amit Yadav",
            doctorId: 3,
            doctorName: "Dr. Neha Sharma",
            appointmentDate: new Date().toISOString().slice(0, 10),
            appointmentTime: "14:00",
            reason: "Skin consultation",
            status: "Completed"
        }
    ]
};


/* =========================
   5. COMMON HELPER FUNCTIONS
   ========================= */

// Safely display text inside HTML.
function esc(value = "") {
    return String(value ?? "").replace(/[&<>"']/g, (ch) => ({
        "&": "&amp;",
        "<": "&lt;",
        ">": "&gt;",
        '"': "&quot;",
        "'": "&#39;"
    })[ch]);
}


// Get the ID from different possible API response formats.
function getId(item) {
    return (
        item.id ??
        item.patientId ??
        item.doctorId ??
        item.appointmentId ??
        item.userId ??
        item.userid
    );
}


// Get a person's name from different response formats.
function nameOf(item) {
    return (
        item.name ??
        item.fullName ??
        item.patientName ??
        item.doctorName ??
        "—"
    );
}


// Convert status text into a CSS-friendly class.
function statusClass(status = "") {
    return String(status)
        .toLowerCase()
        .replace(/\s+/g, "-");
}


// Format a date for display.
function dateLabel(date) {
    if (!date) {
        return "—";
    }

    const d = new Date(date);

    return Number.isNaN(d.getTime())
        ? date
        : d.toLocaleDateString(undefined, {
            day: "2-digit",
            month: "short",
            year: "numeric"
        });
}


// Update the backend connection indicator.
function setConnection(connected, text) {
    $("#connectionLabel").textContent = text;

    $(".connection-dot").classList.toggle(
        "connected",
        connected
    );
}


// Display a success or information message.
function toast(message, icon = "success") {
    if (window.Swal) {
        Swal.fire({
            toast: true,
            position: "top-end",
            showConfirmButton: false,
            timer: 2600,
            icon,
            title: message
        });
    } else {
        alert(message);
    }
}


// Display an error message.
function errorMessage(message) {
    if (window.Swal) {
        Swal.fire({
            icon: "error",
            title: "Something went wrong",
            text: message
        });
    } else {
        alert(message);
    }
}


/* =========================
   6. LOGIN AND LOGOUT VIEW
   ========================= */

function showApp(user = "User") {
    $("#loginView").classList.add("hidden");
    $("#appView").classList.remove("hidden");

    $("#userName").textContent = user;

    const info = Api.getUser() || {};
    const identity = info.user || info.data || info;
    const roles = identity.roleTypes || identity.roles || identity.role || info.roleTypes || info.roles || info.role;
    const roleText = Array.isArray(roles)
        ? roles.map((r) => typeof r === "object" ? (r.authority || r.name || r.role || "") : r).filter(Boolean).join(", ")
        : (typeof roles === "object" ? (roles.authority || roles.name || roles.role || "Signed in") : (roles || "Signed in"));

    $("#userRole").textContent = roleText || "Signed in";
    const isAdmin = String(roleText).toUpperCase().includes("ADMIN");
    document.body.classList.toggle("admin-session", isAdmin);
    document.body.classList.toggle("non-admin-session", !isAdmin);

    $("#year").textContent = new Date().getFullYear();

    navigate("dashboard");
    loadAll();
}


function showLogin() {
    $("#appView").classList.add("hidden");
    $("#loginView").classList.remove("hidden");

    $("#password").value = "";
}


/* =========================
   7. PAGE NAVIGATION
   ========================= */

function navigate(page) {
    $$(".page").forEach((element) => {
        element.classList.remove("active");
    });

    $(`#${page}Page`)?.classList.add("active");

    $$(".nav-link[data-page]").forEach((button) => {
        button.classList.toggle(
            "active",
            button.dataset.page === page
        );
    });

    $("#pageCrumb").textContent =
        page[0].toUpperCase() + page.slice(1);

    $("#sidebar").classList.remove("open");
}


/* =========================
   8. LOAD DATA FROM BACKEND
   ========================= */

async function loadResource(resource) {
    // The current backend integration does not load
    // appointment history through a GET endpoint.
    if (resource === "appointments") {
        state.appointments = [];
        return [];
    }

    try {
        const rows = await Api.getList(resource);

        state[resource] = rows;

        setConnection(
            true,
            "Connected to Spring Boot API"
        );

        return rows;

    } catch (err) {
        setConnection(
            false,
            "API connection/error — check console"
        );

        if (!state.demo) {
            console.warn(`${resource} API:`, err.message);
        }

        if (state.demo) {
            state[resource] = demoData[resource];
            return state[resource];
        }

        state[resource] = [];
        return [];
    }
}


async function loadAll() {
    await Promise.all([
        "patients",
        "doctors",
        "appointments"
    ].map(loadResource));

    renderAll();

    if (!state.demo && Api.endpoints.dashboard) {
        try {
            const stats = await Api.request(Api.endpoints.dashboard);
            if (stats && typeof stats === "object") {
                if (stats.totalPatients != null) $("#totalPatients").textContent = stats.totalPatients;
                if (stats.totalDoctors != null) $("#totalDoctors").textContent = stats.totalDoctors;
                if (stats.totalAppointments != null) $("#totalAppointments").textContent = stats.totalAppointments;
            }
        } catch (error) {
            // Dashboard endpoint may not exist in this backend version; table counts remain as fallback.
            console.info("Dashboard totals endpoint not available:", error.message);
        }
    }
}


/* =========================
   9. RENDER ALL PAGES
   ========================= */

function renderAll() {
    renderDashboard();
    renderPatients();
    renderDoctors();
    renderAppointments();
}


/* =========================
   10. DASHBOARD
   ========================= */

function renderDashboard() {
    $("#totalPatients").textContent =
        state.patients.length;

    $("#totalDoctors").textContent =
        state.doctors.length;

    $("#totalAppointments").textContent =
        state.appointments.length;

    $("#pendingAppointments").textContent =
        state.appointments.filter((appointment) =>
            String(appointment.status || "").toLowerCase() === "pending"
        ).length;

    const notice = $("#dashboardNotice");

    if (notice && !state.demo) {
        notice.innerHTML = `
            Backend connection uses your Spring Boot routes.
            <strong>Appointment history cannot reload yet:</strong>
            AppointmentController currently has POST only;
            add a secured GET /api/appointments endpoint
            to load saved bookings after refresh.
        `;
    }

    const recent = [...state.appointments]
        .slice(-5)
        .reverse();

    $("#recentAppointments").innerHTML = recent.length
        ? recent.map((appointment) => `
            <tr>
                <td>
                    <span class="patient-name">
                        ${esc(
                            appointment.patientName ||
                            lookupName("patients", appointment.patientId) ||
                            nameOf(appointment)
                        )}
                    </span>
                </td>

                <td>
                    ${esc(
                        appointment.doctorName ||
                        lookupName("doctors", appointment.doctorId) ||
                        "—"
                    )}
                </td>

                <td>
                    ${esc(
                        dateLabel(
                            appointment.appointmentDate ||
                            appointment.appointmentTime ||
                            appointment.date
                        )
                    )}
                </td>

                <td>
                    <span class="status ${statusClass(appointment.status)}">
                        ${esc(appointment.status || "Scheduled")}
                    </span>
                </td>
            </tr>
        `).join("")
        : `
            <tr>
                <td colspan="4" class="empty-cell">
                    No appointments found.
                </td>
            </tr>
        `;
}


// Find a patient or doctor by ID and return their name.
function lookupName(resource, id) {
    const item = state[resource].find(
        (entry) => String(getId(entry)) === String(id)
    );

    return item ? nameOf(item) : "";
}


/* =========================
   11. PATIENTS TABLE
   ========================= */

function renderPatients() {
    const query = ($("#patientSearch")?.value || "")
        .toLowerCase();

    const rows = state.patients.filter((patient) => {
        return [
            nameOf(patient),
            patient.email,
            patient.phone
        ].some((value) =>
            String(value || "").toLowerCase().includes(query)
        );
    });

    $("#patientsTable").innerHTML = rows.length
        ? rows.map((patient) => `
            <tr>
                <td>
                    <span class="patient-name">
                        ${esc(nameOf(patient))}
                    </span>

                    <span class="sub-cell">
                        ID: ${esc(getId(patient) ?? "—")}
                    </span>
                </td>

                <td>${esc(patient.email || "—")}</td>

                <td>
                    ${esc(patient.phone || patient.phoneNumber || "—")}
                </td>

                <td>${esc(patient.gender || "—")}</td>

                <td>
                    <button
                        class="action-btn danger"
                        data-delete="patients"
                        data-id="${esc(getId(patient))}"
                    >
                        Delete
                    </button>
                </td>
            </tr>
        `).join("")
        : `
            <tr>
                <td colspan="5" class="empty-cell">
                    No patient records found.
                </td>
            </tr>
        `;
}


/* =========================
   12. DOCTORS TABLE
   ========================= */

function renderDoctors() {
    const query = ($("#doctorSearch")?.value || "")
        .toLowerCase();

    const rows = state.doctors.filter((doctor) => {
        return [
            nameOf(doctor),
            doctor.specialization ||
                doctor.specilization ||
                doctor.speciality,
            doctor.email
        ].some((value) =>
            String(value || "").toLowerCase().includes(query)
        );
    });

    $("#doctorsTable").innerHTML = rows.length
        ? rows.map((doctor) => `
            <tr>
                <td>
                    <span class="patient-name">
                        ${esc(nameOf(doctor))}
                    </span>

                    <span class="sub-cell">
                        ID: ${esc(getId(doctor) ?? "—")}
                    </span>
                </td>

                <td>
                    ${esc(
                        doctor.specialization ||
                        doctor.specilization ||
                        doctor.speciality ||
                        "—"
                    )}
                </td>

                <td>${esc(doctor.email || "—")}</td>

                <td>
                    ${esc(doctor.phone || doctor.phoneNumber || "—")}
                </td>

                <td>
                    <span class="sub-cell">
                        Onboarded doctor
                    </span>
                </td>
            </tr>
        `).join("")
        : `
            <tr>
                <td colspan="5" class="empty-cell">
                    No doctor records found.
                </td>
            </tr>
        `;
}


/* =========================
   13. APPOINTMENTS TABLE
   ========================= */

function renderAppointments() {
    const query = ($("#appointmentSearch")?.value || "")
        .toLowerCase();

    const rows = state.appointments.filter((appointment) => {
        return [
            appointment.patientName,
            lookupName("patients", appointment.patientId),
            appointment.doctorName,
            lookupName("doctors", appointment.doctorId),
            appointment.status
        ].some((value) =>
            String(value || "").toLowerCase().includes(query)
        );
    });

    $("#appointmentsTable").innerHTML = rows.length
        ? rows.map((appointment) => {
            const time = appointment.appointmentTime || appointment.time || "";

            const displayTime =
                appointment.appointmentTimeLabel ||
                (time.includes("T")
                    ? time.split("T")[1]?.slice(0, 5)
                    : time);

            return `
                <tr>
                    <td>
                        ${esc(
                            appointment.patientName ||
                            lookupName("patients", appointment.patientId) ||
                            "—"
                        )}
                    </td>

                    <td>
                        ${esc(
                            appointment.doctorName ||
                            lookupName("doctors", appointment.doctorId) ||
                            "—"
                        )}
                    </td>

                    <td>
                        ${esc(
                            dateLabel(
                                appointment.appointmentDate ||
                                appointment.appointmentTime ||
                                appointment.date
                            )
                        )}

                        <span class="sub-cell">
                            ${esc(displayTime)}
                        </span>
                    </td>

                    <td>${esc(appointment.reason || "—")}</td>

                    <td>
                        <span class="status ${statusClass(appointment.status)}">
                            ${esc(appointment.status || "Scheduled")}
                        </span>
                    </td>

                    <td>
                        <span class="sub-cell">Saved booking</span>
                    </td>
                </tr>
            `;
        }).join("")
        : `
            <tr>
                <td colspan="6" class="empty-cell">
                    No appointments found.
                </td>
            </tr>
        `;
}


/* =========================
   14. OPEN ADD / EDIT DIALOG
   ========================= */

function openRecordDialog(resource, item = null) {
    state.dialogType = resource;
    state.editingId = item ? getId(item) : null;

    const resourceName =
        resource === "patients"
            ? "patient"
            : resource === "doctors"
                ? "doctor"
                : "appointment";

    $("#dialogTitle").textContent =
        `${item ? "Edit" : "Add"} ${resourceName}`;

    $("#dialogEyebrow").textContent =
        item ? "UPDATE RECORD" : "NEW RECORD";

    $("#dialogError").textContent = "";

    $("#dialogFields").innerHTML = fields[resource]
        .map((field) => {
            const value = item?.[field.key] ?? "";

            const fieldClass = field.wide
                ? "field wide"
                : "field";

            let control;

            if (field.type === "select") {
                control = `
                    <select
                        name="${field.key}"
                        ${field.required ? "required" : ""}
                    >
                        <option value="">Select…</option>

                        ${field.options.map((option) => `
                            <option
                                value="${esc(option)}"
                                ${
                                    String(value).toLowerCase() ===
                                    option.toLowerCase()
                                        ? "selected"
                                        : ""
                                }
                            >
                                ${esc(option)}
                            </option>
                        `).join("")}
                    </select>
                `;
            } else {
                control = `
                    <input
                        name="${field.key}"
                        type="${field.type || "text"}"
                        value="${esc(value)}"
                        placeholder="${esc(field.label)}"
                        ${field.required ? "required" : ""}
                        ${field.type === "number" ? 'min="0"' : ""}
                    >
                `;
            }

            return `
                <div class="${fieldClass}">
                    <label>
                        ${esc(field.label)}
                        ${field.required ? "*" : ""}
                    </label>

                    ${control}
                </div>
            `;
        })
        .join("");

    $("#recordDialog").showModal();
}


/* =========================
   15. SAVE RECORD
   ========================= */

async function saveRecord(event) {
    event.preventDefault();

    const resource = state.dialogType;

    const payload = Object.fromEntries(
        new FormData(event.currentTarget).entries()
    );

    // Demo mode stores data only in browser memory.
    if (state.demo) {
        const rows = state[resource];

        if (state.editingId !== null) {
            const index = rows.findIndex(
                (item) =>
                    String(getId(item)) === String(state.editingId)
            );

            if (index >= 0) {
                rows[index] = {
                    ...rows[index],
                    ...payload
                };
            }
        } else {
            rows.unshift({
                ...payload,
                id: Date.now()
            });
        }

        $("#recordDialog").close();

        renderAll();
        toast("Demo record saved");

        return;
    }

    try {
        // The payload fields must match the backend DTO.

        if (state.editingId !== null) {
            await Api.update(
                resource,
                state.editingId,
                payload
            );
        } else {
            const created = await Api.create(
                resource,
                payload
            );

            if (resource === "appointments") {
                const appointmentDateTime =
                    payload.appointmentDate &&
                    payload.appointmentTime
                        ? `${payload.appointmentDate}T${payload.appointmentTime}:00`
                        : payload.appointmentTime;

                state.appointments.unshift({
                    ...(created || {}),
                    id: created?.id,
                    patientId: Number(payload.patientId),
                    doctorId: Number(payload.doctorId),
                    appointmentTime: appointmentDateTime,
                    appointmentDate: payload.appointmentDate,
                    appointmentTimeLabel: payload.appointmentTime,
                    reason: payload.reason,
                    status: "Scheduled"
                });
            }
        }

        $("#recordDialog").close();

        if (resource !== "appointments") {
            await loadAll();
        } else {
            renderAll();
        }

        toast(
            resource === "appointments"
                ? "Appointment request accepted by backend. Full admin history needs a GET-all endpoint."
                : resource === "doctors"
                    ? "Doctor onboarded. Doctor list refreshed from backend."
                    : "Record saved by backend. List refreshed from backend."
        );

    } catch (err) {
        $("#dialogError").textContent = err.message;
    }
}


/* =========================
   16. DELETE RECORD
   ========================= */

async function deleteRecord(resource, id) {
    const result = window.Swal
        ? await Swal.fire({
            title: "Delete this record?",
            text: "This action may not be reversible.",
            icon: "warning",
            showCancelButton: true,
            confirmButtonText: "Delete",
            confirmButtonColor: "#d9485f"
        })
        : {
            isConfirmed: confirm("Delete this record?")
        };

    if (!result.isConfirmed) {
        return;
    }

    // Demo mode deletion does not affect the database.
    if (state.demo) {
        state[resource] = state[resource].filter(
            (item) => String(getId(item)) !== String(id)
        );

        renderAll();
        toast("Demo record deleted");

        return;
    }

    try {
        await Api.remove(resource, id);

        await loadAll();

        toast("Record deleted");

    } catch (err) {
        errorMessage(err.message);
    }
}


/* =========================
   17. LOGIN FORM EVENT
   ========================= */

$("#loginForm").addEventListener("submit", async (event) => {
    event.preventDefault();

    $("#loginError").textContent = "";

    try {
        const result = await Api.login(
            $("#email").value.trim(),
            $("#password").value
        );

        state.demo = false;

        showApp(
            result?.username ||
            result?.user?.username ||
            $("#email").value.trim()
        );

    } catch (err) {
        $("#loginError").textContent = err.message;
    }
});


/* =========================
   18. DEMO MODE
   ========================= */

$("#demoBtn").addEventListener("click", () => {
    state.demo = true;

    state.patients = demoData.patients.map(
        (item) => ({ ...item })
    );

    state.doctors = demoData.doctors.map(
        (item) => ({ ...item })
    );

    state.appointments = demoData.appointments.map(
        (item) => ({ ...item })
    );

    setConnection(
        false,
        "Demo mode — no backend connection"
    );

    showApp("Demo Administrator");
});


/* =========================
   19. LOGOUT
   ========================= */

$("#logoutBtn").addEventListener("click", () => {
    Api.setToken(null);
    Api.setUser(null);

    state.demo = false;

    showLogin();
});


/* =========================
   20. NAVIGATION EVENTS
   ========================= */

$("#mainNav").addEventListener("click", (event) => {
    const button = event.target.closest("[data-page]");

    if (button) {
        navigate(button.dataset.page);
    }
});


document.addEventListener("click", (event) => {
    const goButton = event.target.closest("[data-go]");

    if (goButton) {
        navigate(goButton.dataset.go);
    }

    const editButton = event.target.closest("[data-edit]");

    if (editButton) {
        const resource = editButton.dataset.edit;

        const item = state[resource].find(
            (entry) =>
                String(getId(entry)) === String(editButton.dataset.id)
        );

        if (item) {
            openRecordDialog(resource, item);
        }
    }

    const deleteButton = event.target.closest("[data-delete]");

    if (deleteButton) {
        deleteRecord(
            deleteButton.dataset.delete,
            deleteButton.dataset.id
        );
    }
});


/* =========================
   21. MOBILE SIDEBAR
   ========================= */

$("#menuBtn").addEventListener("click", () => {
    $("#sidebar").classList.toggle("open");
});


/* =========================
   22. ADD RECORD BUTTONS
   ========================= */

$("#addPatientBtn").addEventListener("click", () => {
    openRecordDialog("patients");
});


$("#addDoctorBtn").addEventListener("click", () => {
    openRecordDialog("doctors");
});


$("#addAppointmentBtn").addEventListener("click", () => {
    openRecordDialog("appointments");
});


/* =========================
   23. DIALOG BUTTONS
   ========================= */

$("#closeDialog").addEventListener("click", () => {
    $("#recordDialog").close();
});


$("#cancelDialog").addEventListener("click", () => {
    $("#recordDialog").close();
});


$("#recordForm").addEventListener("submit", saveRecord);


/* =========================
   24. SEARCH EVENTS
   ========================= */

$("#patientSearch").addEventListener("input", renderPatients);

$("#doctorSearch").addEventListener("input", renderDoctors);

$("#appointmentSearch").addEventListener(
    "input",
    renderAppointments
);


/* =========================
   25. REFRESH BUTTONS
   ========================= */

$("#refreshPatients").addEventListener("click", async () => {
    if (!state.demo) {
        await loadResource("patients");
    }

    renderPatients();
});


$("#refreshDoctors").addEventListener("click", async () => {
    if (!state.demo) {
        await loadResource("doctors");
    }

    renderDoctors();
});


$("#refreshAppointments").addEventListener("click", async () => {
    if (!state.demo) {
        await loadResource("appointments");
    }

    renderAppointments();
});


/* =========================
   26. INITIALIZE FOOTER YEAR
   ========================= */

$("#year").textContent = new Date().getFullYear();

/* CREATE ACCOUNT: SWITCH FORMS */

$("#showSignup").addEventListener("click", (event) => {
    event.preventDefault();
    $("#loginForm").classList.add("hidden");
    $("#signupForm").classList.remove("hidden");
    $("#signupError").textContent = "";
    $("#signupName").focus();
});

$("#showLogin").addEventListener("click", (event) => {
    event.preventDefault();

    $("#signupForm").classList.add("hidden");
    $("#loginForm").classList.remove("hidden");

    $("#loginError").textContent = "";
    $("#signupError").textContent = "";
});


/* CREATE ACCOUNT: SUBMIT FORM */

$("#signupForm").addEventListener("submit", async (event) => {
    event.preventDefault();

    const name = $("#signupName").value.trim();
    const email = $("#signupEmail").value.trim();
    const password = $("#signupPassword").value;
    const confirmPassword = $("#confirmPassword").value;
    const role = $("#signupRole").value;
    const error = $("#signupError");
    const button = $("#signupForm button[type='submit']");

    error.textContent = "";

    if (password !== confirmPassword) {
        error.textContent = "Passwords do not match.";
        return;
    }

    if (!name || !email || !password) {
        error.textContent = "Please fill in all required fields.";
        return;
    }

    button.disabled = true;
    button.textContent = "Creating account...";

    try {
        const signupResult = await Api.signup(name, email, password, role);
        const signupData = signupResult?.data || signupResult?.user || signupResult || {};
        const newUserId = signupData.userId ?? signupData.id ?? signupData.user?.id;
        const successText = role === "DOCTOR"
            ? `Doctor login account created. To show this doctor in the doctor list, sign in with the existing ADMIN account and use Add Doctor with this User ID${newUserId != null ? `: ${newUserId}` : " (find the ID in the users table / signup response)"}.`
            : "Patient account and patient profile created. Sign in with this account to continue.";

        if (window.Swal) {
            await Swal.fire({
                icon: "success",
                title: "Account created!",
                text: successText
            });
        } else {
            alert(successText);
        }

        $("#signupForm").reset();
        $("#signupForm").classList.add("hidden");
        $("#loginForm").classList.remove("hidden");
        $("#email").value = email;

    } catch (err) {
        error.textContent =
            err.message || "Unable to create account.";
    } finally {
        button.disabled = false;
        button.textContent = "Create Account";
    }
});


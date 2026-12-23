/* MediCare API client — Spring Boot backend */
"use strict";

const API_BASE_URL = "https://hospitalmanagementsystem-nuz5.onrender.com";

const ENDPOINTS = Object.freeze({
    login: "/api/auth/login",
    signup: "/api/auth/signup",
    patients: "/api/admin/patients",
    patient: "/api/patient",
    doctors: "/api/public/doctors",
    // This route should match the @PostMapping in the project's DoctorController.
    createDoctor: "/api/admin/OnBoardnewDoctors",
    appointments: "/api/appointments",
    dashboard: "/api/admin/dashboard"
});

const Api = (() => {
    const tokenKey = "medicare_access_token";
    const userKey = "medicare_user";

    const getToken = () => localStorage.getItem(tokenKey);

    function setToken(token) {
        if (token) localStorage.setItem(tokenKey, token);
        else localStorage.removeItem(tokenKey);
    }

    function setUser(user) {
        if (user) localStorage.setItem(userKey, JSON.stringify(user));
        else localStorage.removeItem(userKey);
    }

    function getUser() {
        try {
            return JSON.parse(localStorage.getItem(userKey) || "null");
        } catch {
            return null;
        }
    }

    async function request(path, options = {}) {
        const headers = {
            Accept: "application/json",
            ...(options.headers || {})
        };

        if (options.body && !(options.body instanceof FormData)) {
            headers["Content-Type"] = "application/json";
        }

        // Login and signup are public endpoints: NEVER send a saved JWT to them.
        // An expired token in localStorage was causing signup to fail with JWT expired.
        const isPublicAuthRequest = path === ENDPOINTS.login || path === ENDPOINTS.signup;
        if (isPublicAuthRequest) {
            delete headers.Authorization;
        } else {
            const token = getToken();
            if (token) headers.Authorization = `Bearer ${token}`;
        }

        let response;
        try {
            response = await fetch(`${API_BASE_URL}${path}`, {
                ...options,
                headers
            });
        } catch (error) {
            throw new Error(
                `Backend se connection nahi ho pa raha (${API_BASE_URL}). ` +
                "Spring Boot run hai ya nahi, aur CORS settings check karo."
            );
        }

        const raw = await response.text();
        let data = null;

        if (raw) {
            try {
                data = JSON.parse(raw);
            } catch {
                data = raw;
            }
        }

        if (!response.ok) {
            const message =
                (data && typeof data === "object" &&
                    (data.message || data.error || data.detail)) ||
                (typeof data === "string" && data.trim()) ||
                `Request failed (${response.status})`;

            // Don't silently erase a valid session on a signup/other request failure.
            if (response.status === 401 && path === ENDPOINTS.login) {
                setToken(null);
                setUser(null);
            }
            throw new Error(message);
        }

        return data;
    }

    function listFrom(data) {
        if (Array.isArray(data)) return data;
        if (!data || typeof data !== "object") return [];
        if (Array.isArray(data.content)) return data.content;
        if (Array.isArray(data.data)) return data.data;
        if (Array.isArray(data.items)) return data.items;
        if (Array.isArray(data.patients)) return data.patients;
        if (Array.isArray(data.doctors)) return data.doctors;
        return [];
    }

    async function login(username, password) {
        // Remove an old/expired session before authenticating with new credentials.
        setToken(null);
        setUser(null);
        const result = await request(ENDPOINTS.login, {
            method: "POST",
            body: JSON.stringify({ username, password })
        });

        const token =
            result?.jwt ||
            result?.token ||
            result?.accessToken ||
            result?.access_token;

        if (!token) {
            throw new Error(
                "Login response mein JWT token nahi mila. LoginResponseDto ka response format check karo."
            );
        }

        setToken(token);
        setUser(result);
        return result;
    }

    async function signup(name, email, password, role = "PATIENT") {
        // Signup is public; never let a stale session token block account creation.
        setToken(null);
        setUser(null);
        const allowedPublicRoles = new Set(["PATIENT", "DOCTOR"]);
        const selectedRole = allowedPublicRoles.has(role) ? role : "PATIENT";
        return request(ENDPOINTS.signup, {
            method: "POST",
            body: JSON.stringify({
                username: email,
                name,
                password,
                roleTypes: [selectedRole]
            })
        });
    }

    async function getList(resource) {
        if (resource === "appointments") {
            // The supplied backend has GET /appointments/my for the signed-in patient.
            // There is no confirmed admin-wide GET route, so do not invent one.
            try {
                return listFrom(await request(`${ENDPOINTS.appointments}/my`));
            } catch (error) {
                // Admin/doctor accounts may not be allowed to use the patient-only route.
                console.info("Appointment list endpoint unavailable for this account:", error.message);
                return [];
            }
        }

        // AdminController requires pagination parameters for the patient list.
        const path = resource === "patients"
            ? `${ENDPOINTS.patients}?page=0&size=100`
            : ENDPOINTS.doctors;

        return listFrom(await request(path));
    }

    async function create(resource, payload) {
        if (resource === "patients") {
            // Patient account creation follows the existing signup endpoint.
            return signup(
                payload.name,
                payload.email || payload.username,
                payload.password,
                payload.role || "PATIENT"
            );
        }

        if (resource === "doctors") {
            const userId = Number(payload.userId);
            if (!Number.isInteger(userId) || userId <= 0) {
                throw new Error("Doctor onboard karne ke liye pehle se bane DOCTOR user ka valid User ID do.");
            }
            // Exact fields from OnboardDoctorRequestDto: userId, name, specialization.
            return request(ENDPOINTS.createDoctor, {
                method: "POST",
                body: JSON.stringify({
                    userId,
                    name: String(payload.name || "").trim(),
                    specialization: String(payload.specialization || "").trim()
                })
            });
        }

        if (resource === "appointments") {
            const dateTime = payload.appointmentDate && payload.appointmentTime
                ? `${payload.appointmentDate}T${payload.appointmentTime}:00`
                : payload.appointmentTime;

            return request(ENDPOINTS.appointments, {
                method: "POST",
                body: JSON.stringify({
                    patientid: Number(payload.patientId),
                    doctorid: Number(payload.doctorId),
                    appointmentTime: dateTime,
                    reason: payload.reason || ""
                })
            });
        }

        throw new Error("This create operation is not configured for the backend.");
    }

    async function update(resource) {
        throw new Error(
            `Backend mein ${resource} update endpoint abhi supplied controller code se confirm nahi hai.`
        );
    }

    async function remove(resource, id) {
        if (resource === "patients") {
            return request(
                `${ENDPOINTS.patient}/${encodeURIComponent(id)}`,
                { method: "DELETE" }
            );
        }
        throw new Error(`Backend mein ${resource} delete endpoint configured nahi hai.`);
    }

    return {
        request, login, signup, getList, create, update, remove,
        setToken, getToken, setUser, getUser, listFrom,
        endpoints: ENDPOINTS
    };
})();

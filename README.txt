MediCare frontend files

Folder layout must stay exactly like this:
index.html
css/style.css
js/api.js
js/app.js

Run Spring Boot on http://localhost:8080 and open index.html with VS Code Live Server.

Backend integration used from the previously supplied controller/DTO details:
- Login/signup: /api/auth/login and /api/auth/signup
- Patient list: /api/admin/patients?page=0&size=100 (paged response supported)
- Doctor list: /api/public/doctors
- Doctor onboarding: POST /api/admin/OnBoardnewDoctors with { userId, name, specialization }
- Appointment create: POST /api/appointments with { patientid, doctorid, appointmentTime, reason }
- Appointment list: GET /api/appointments/my is patient-scoped; no admin-wide GET-all route was confirmed.

Important workflow:
1. Admin logs in using the existing admin account created in the backend/database. Public signup must not create ADMIN accounts.
2. To add a doctor: first create a login account with role DOCTOR; then sign in as ADMIN and onboard the doctor using that account's User ID, name and specialization. A DOCTOR login account alone does not create a Doctor profile.
3. Patient signup sends roleTypes:["PATIENT"]. The backend signup service creates both User and Patient when PATIENT is included.
4. Do not treat a front-end display as proof of persistence. Check the API response and MySQL after create operations.
5. Full appointment history for admins requires a secured GET-all appointments endpoint in the backend; this frontend does not fake that endpoint.

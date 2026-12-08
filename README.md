# LMS App

A mobile Learning Management System. Lecturers create courses, upload materials and run timed quizzes. Students enrol with a key, study, and take quizzes that are marked automatically.

**Stack:** React Native (Expo) · Node.js · Express 5 · MongoDB (Mongoose) · Cloudinary · JWT

## Project structure

```text
backend/   Express API, database models, authentication, and file handling
mobile/    Expo React Native app for iPhone and Android (the frontend)
postman/   API requests for manual testing
```

There is one client application, so it lives in `mobile/`. A separate `frontend/` folder is only needed if this project later gets a web app too.

## Features (backend)
- Register / login with JWT, roles: student, lecturer, admin
- Admin approves new lecturers
- Courses with an enrol key, enrolment
- Materials: file upload (PDF/Word/PPT to Cloudinary), YouTube videos, links
- Quizzes: draft/publish, answers hidden from students, one timed attempt, auto-marking
- Assignments: lecturers set deadlines and marks; students submit text or files; lecturers grade with feedback

## Run the backend
```bash
cd backend
npm install
cp .env.example .env     # then fill in your own values
npm run seed:admin       # creates the admin account
npm run dev              # http://localhost:5001
```

To enable **Forgot password**, set `RESEND_API_KEY` and `PASSWORD_RESET_FROM` in the backend environment. The sender must be verified in Resend. Lumen emails a single-use code that expires after 20 minutes.

## Run the mobile app

In a second terminal, from the repository root:

```bash
cd mobile
npm install
```

Set `EXPO_PUBLIC_API_URL` in `mobile/.env` to the backend address followed by `/api`. On a physical phone, use your Mac's current local network IP instead of `localhost`, for example `http://192.168.1.20:5001/api`. The phone and Mac must be on the same network, and the backend must be running.

Then start Expo:

```bash
npx expo start
```

Scan the QR code with Expo Go. After changing `mobile/.env`, restart Expo so it loads the new address.

## Host the API for installed builds

The APK runs on the phone. Host the Express API at a public HTTPS address so the app can connect outside your local network.

On Render, create a Node Web Service from this repository with the following settings. [Render Express deployment guide](https://render.com/docs/deploy-node-express-app)

| Setting | Value |
| --- | --- |
| Root Directory | `backend` |
| Build Command | `npm ci` |
| Start Command | `npm start` |
| Health Check Path | `/` |

Set `MONGO_URI`, `JWT_SECRET`, and `JWT_EXPIRE` in the host environment. Use the Cloudinary, Mux, and Resend variables in [backend/.env.example](backend/.env.example) for uploads, private video, and password reset email. The host supplies `PORT`. Open the deployed service root and confirm it returns `{"message":"LMS API is running"}`. Run `npm run seed:admin` once from `backend/` with the hosted database URI and your chosen admin credentials.

## Build an Android APK

Run these commands from `mobile/` using the Expo account that will own the app.

```bash
npx eas-cli@latest login
npx eas-cli@latest build:configure --platform android
npx eas-cli@latest env:create --environment preview --name EXPO_PUBLIC_API_URL --value https://YOUR-API-HOST/api --visibility plaintext
npx eas-cli@latest build --platform android --profile preview
```

Replace `https://YOUR-API-HOST/api` with the deployed API URL, including `/api`. On the first build, link the app to your Expo project and let EAS generate an Android keystore if you do not already have one. Open the APK download link from the completed build on your Android device to install it. [Expo APK guide](https://docs.expo.dev/build-reference/apk/) · [Expo build environments](https://docs.expo.dev/eas/environment-variables/)

For Google Play, set the same variable in the `production` environment and run `npx eas-cli@latest build --platform android --profile production` to create an AAB. For iOS, use `--platform ios` with the production profile and an Apple Developer account. This project uses `com.abdullahalhar.lumen` as the Android package and iOS bundle identifier. If you already have a store listing, use its existing identifier before building.

## Main API routes
Protected routes require an `Authorization: Bearer <token>` header.

### Auth
| Method | Route | Who |
|---|---|---|
| POST | /api/auth/register | anyone |
| POST | /api/auth/login | anyone |
| POST | /api/auth/forgot-password | anyone |
| POST | /api/auth/reset-password | anyone with a valid reset code |
| GET | /api/auth/me | logged in |
| PATCH | /api/auth/me | logged in |
| PATCH | /api/auth/me/password | logged in |

### Users (admin)
| Method | Route | Who |
|---|---|---|
| GET | /api/users/pending-lecturers | admin |
| PUT | /api/users/approve-lecturer/:id | admin |

### Courses
| Method | Route | Who |
|---|---|---|
| GET | /api/courses | logged in |
| POST | /api/courses | lecturer |
| GET | /api/courses/my | student (own courses) |
| GET | /api/courses/:id | logged in |
| PATCH | /api/courses/:id | owner lecturer / admin |
| DELETE | /api/courses/:id | owner lecturer / admin |

### Enrolment
| Method | Route | Who |
|---|---|---|
| POST | /api/courses/:id/enrol | student (with enrol key) |
| DELETE | /api/courses/:id/enrol | student |
| GET | /api/courses/:id/students | owner lecturer / admin |

### Materials
| Method | Route | Who |
|---|---|---|
| GET | /api/courses/:id/materials | owner, admin, enrolled students |
| POST | /api/courses/:id/materials | owner lecturer / admin |
| DELETE | /api/courses/:id/materials/:materialId | owner lecturer / admin |

### Assignments
| Method | Route | Who |
|---|---|---|
| GET | /api/courses/:id/assignments | course owner, admin, enrolled students |
| POST | /api/courses/:id/assignments | course owner lecturer / admin |
| GET | /api/assignments/:assignmentId | course owner, admin, enrolled students |
| PATCH | /api/assignments/:assignmentId | course owner lecturer / admin |
| DELETE | /api/assignments/:assignmentId | course owner lecturer / admin |
| POST | /api/assignments/:assignmentId/submit | enrolled student (before deadline) |
| GET | /api/assignments/:assignmentId/my-submission | enrolled student |
| GET | /api/assignments/:assignmentId/submissions | course owner lecturer / admin |
| PATCH | /api/assignments/submissions/:submissionId/grade | course owner lecturer / admin |

### Quizzes
| Method | Route | Who |
|---|---|---|
| GET | /api/courses/:id/quizzes | owner, admin, enrolled students (published only) |
| POST | /api/courses/:id/quizzes | owner lecturer / admin |
| GET | /api/quizzes/:quizId | owner, admin, enrolled students (no answers) |
| PATCH | /api/quizzes/:quizId | owner lecturer / admin (unpublished, no attempts) |
| DELETE | /api/quizzes/:quizId | owner lecturer / admin |
| PATCH | /api/quizzes/:quizId/publish | owner lecturer / admin |

### Quiz attempts
| Method | Route | Who |
|---|---|---|
| POST | /api/quizzes/:quizId/start | enrolled student |
| POST | /api/quizzes/:quizId/submit | student |
| GET | /api/quizzes/:quizId/my-attempt | student |
| GET | /api/quizzes/:quizId/attempts | owner lecturer / admin |

## Testing
Open the `postman/collections/LMS API` folder in Postman.

## Author
Abdullah — https://github.com/abdullah-alhar

## Private course videos

Add a **Private video** material and select the original video file. The app uploads it directly to Mux, which processes it for streaming. A lecturer can replace a YouTube lesson by uploading its original file, checking playback, and then removing the old YouTube material.

Configure these values in the backend environment and restart the API:

- `MUX_TOKEN_ID` and `MUX_TOKEN_SECRET` from a Mux Video API access token with read/write permissions.
- `MUX_SIGNING_KEY_ID` and `MUX_SIGNING_PRIVATE_KEY` from a signing key in the same Mux environment. Use the base64-encoded PEM key for the latter.

The playback endpoint checks course access before issuing a URL signed for a single video. Links expire after 10 minutes. The mobile player renews its URL during longer sessions and attempts to resume at the current position. All credentials belong on the backend.

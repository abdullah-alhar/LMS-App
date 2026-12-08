# Lumen stability audit · Phase 1

A student can lose quiz answers when reopening the app. A failed quiz submission can also leave the Submit button looking ready while every further tap is ignored. These are the first student-facing repairs to verify. On the server, startup and authentication errors can make a healthy account look signed out.

This is a source audit of the current working copy, including its existing edits. It covers all 26 mobile screens, shared controls, services, Express routes and controllers, the design guide and all 24 screen references. High means a core task can fail, data can be lost, or the result can mislead someone about their account. Medium means a recoverable failure or significant usability problem. Low means a limited presentation or diagnostic issue. Device-dependent observations are marked for verification.

## A. Backend connection

| ID | Impact | Finding and evidence |
|---|---|---|
| A1 | High | The documented local address assumes port 5001. The server passes the environment value directly to listen with no default. A missing database URL fails inside Mongoose and the startup catch only logs. A missing signing secret is first discovered when issuing or verifying a token. Check startup with each setting omitted in isolation. See backend/server.js, config/db.js and utils/generateToken.js. |
| A2 | Medium | GET / reports success without checking MongoDB. GET /api/health falls through to 404. A host checking the documented root can continue reporting success after MongoDB disconnects. |
| A3 | High | The mobile HTTP client checks only whether the base URL is truthy. Whitespace, a malformed address or an address missing the API prefix reaches the request layer. A missing address throws setup instructions on each request. There is no common connection/retry state. Saved-session startup treats a timeout or offline response as a reason to open onboarding. See services/httpClient.js and app/index.js. |
| A4 | High | The shared client has no response handler. Home, Course and Profile handle some 401s locally. Browse, Tasks, registration-adjacent restore and numerous protected actions have different outcomes. Concurrent requests lack a shared sign-out guard. Public login also uses 401 for bad credentials and must keep the visitor on the form. |
| A5 | High | The authentication middleware catches database lookup failures in the same block as token verification. A database outage returns 401 for a valid token, and some screens erase that session. An unrecognised storage/server failure needs a server error response. |
| A6 | Medium | A damaged saved session makes JSON.parse throw. Every request, including public login and password reset, reads that same stored value before sending. There is no recovery path in sessionStorage.js or httpClient.js. Legacy plain-token support already exists. |
| A7 | Medium | JWT_EXPIRE is passed directly to the signing library as expiresIn. A missing or invalid duration can pass startup and fail the first successful login or password change. Check it alongside startup settings. |
| A8 | Medium | File materials and assignment submissions inherit the 10-second JSON request timeout, including transfer and server processing. On a slow connection the app can report failure while the server is still completing the upload. The document reader and profile/thumbnail upload already set longer limits. |
| A9 | Medium | Both public auth handlers call string operations on email without first checking its type. An invalid input type can become a 500 instead of a client validation error. The shared upload handler also returns 400 for a file over its configured size rather than 413. See authController.js and errorMiddleware.js. |
| A10 | Medium | There are four backend test files, but package.json has no test script. The ordinary npm test entry point cannot run them. |
| A11 | Medium | The admin dashboard excludes deactivated applicants from its pending count. The approvals controller lists all unapproved lecturers, including deactivated ones. The home count and queue can disagree. |

**Contract review.** Auth registration, login, reset and profile calls match their Express methods. The client consumes the login token and user object and reads the current profile directly. Course, enrolment, roster, material, protected document, private playback, assignment, submission, grading, quiz, attempt and user-management service paths have corresponding mounted routes. Collection consumers use arrays. Private playback handles 202 separately from ready playback. Course and assessment writes have role and controller checks, student-only calls use student guards, and the users router is admin-only. Pending lecturers are refused at login. Error middleware and the reviewed controllers generally already return an object containing message. The audit found no general response-envelope or HTTP-verb mismatch. Express enables CORS globally with the standard middleware. No source evidence identifies CORS as the cause of a native connection failure. Deployment reachability, browser preflight through a proxy and role outcomes against real records remain unverified.

## B. Buttons and links

A syntax-tree inventory found 225 Pressable, AppButton and Link elements. All Pressable/AppButton elements without their own onPress were children of a Link (49 controls). No literal empty tap handler or missing static screen destination was found. The failures below occur inside handlers, labels or generated destinations.

| ID | Impact | Finding and evidence |
|---|---|---|
| B1 | High | In take-quiz/[quizId].js, submitAnswers locks submittingRef before the request. After a connection error, finally clears only the visible busy state. A second press immediately returns. A student can miss the submission window. |
| B2 | Medium | Create course and Course details check for the browser clipboard API and show success unconditionally. On a phone without that API, or when writing fails, Copy still says the code was copied. See create-course.js and course/[id].js. |
| B3 | Medium | Student Home labels its action “Open module” and lists “PDF · Slides · Lab” for any featured course. The link carries only the course ID and opens course detail even for a course with no such material. |
| B4 | Medium | Tapping the splash screen routes directly to Get started, even when an existing valid session would automatically go to Home. It also suppresses the pending automatic destination. |
| B5 | Medium | Quiz editor builds its Back, create and post-save destinations from courseId without guarding a missing parameter. Opening that screen directly can generate an invalid course path or send a create request without a real course. The quiz and assignment list headers also construct their no-history Back destination from the missing ID in their error states. |
| B6 | Medium | Pending approval gives every applicant the same sample reference in Contact admin. An administrator cannot use it to identify the actual request. Registration already receives the applicant identity but navigates without passing even the name. |

## C. Dead ends and recovery

| ID | Impact | Finding and evidence |
|---|---|---|
| C1 | High | The edit-quiz load failure opens default editable fields and offers no reload. Someone trying to recover can enter replacement content and save over an existing draft. Keep Save unavailable until that draft loads. See quiz-editor.js. |
| C2 | Medium | Enrolment's initial course-load error offers only Back to courses. Course creation's initial account/lecturer lookup exposes the form with Create disabled and no reload action. Course detail's roster error has text but no retry in EnrolledStudentsList. |
| C3 | Medium | Login can report that a saved session check failed, but its Retry is enabled only after a manual sign-in failure and reruns manual login. Startup itself offers no retry for that check. |
| C4 | Medium | The student Home refresh-error branch shows a message without retry. Lecturer/admin Home do not render that refresh error. See also E2 for the tabs that hide refresh failures. |
| C5 | Medium | Saved Word and PowerPoint material appears by name and date in Downloads, but the app stores it privately, and only PDF rows offer an action. The Save → View path ends before the learner can use the file. |
| C6 | Medium | Private video retries a processing response every eight seconds indefinitely. The YouTube player waits for a ready/error event without a startup deadline. A stalled processing job or embed can keep the learner waiting. Material link also lacks explicit loading feedback and HTTP-status error handling in its WebView. |
| C7 | Low | Get started replaces itself with Login, which has no Back control to the welcome screen. Get started has only a forward action. Splash is an entry point, and the role home screens already provide tab exits. Register, recovery and pending approval do provide return-to-login controls. |
| C8 | Medium | Assignment review shows “No submissions yet” when loading submissions fails and there are no cached rows. A separate error is shown, but the empty message can mislead a lecturer. See course-assignments/[courseId].js. |
| C9 | Medium | A single malformed metadata file can throw from JSON.parse while listing downloads. Retry reads the same file again and blocks access to all the other saved files. See documentService.js. |

## D. Glitches and repeated work

| ID | Impact | Finding and evidence |
|---|---|---|
| D1 | High | Quiz draft keys contain a colon. The installed Expo SecureStore implementation rejects that character before reading or writing. All three draft helpers swallow the exception, so returning students can resume an attempt with blank answers. A corrected key must also distinguish accounts sharing a phone. |
| D2 | High | Switching courses in the Materials tab reuses CourseMaterialsSection. Its effect cancels only the timer that starts the request. A slower previous response can overwrite the selected course's materials. Editor/selection state also survives the switch. Check with two courses and deliberately reversed response order. |
| D3 | Medium | Several focus loaders (Browse, Tasks, Materials, Users and Profile) do not ignore late responses on blur or refocus. Overlapping refreshes can replace newer data. The Home loader guards stale results, but does not pass its abort signal to its service calls. |
| D4 | Medium | Splash checks the user and Home immediately requests the same profile again. Home and other tabs can briefly render student navigation before resolving the actual role. Login starts a saved-session restore while manual login remains active. Both success paths can navigate. |
| D5 | Medium | The student quiz list requests the attempt for every quiz separately. One failed lookup hides the entire list. Admin Home also requests the pending queue separately from statistics which already include a pending count. |
| D6 | Medium | Profile's name/password dialogs and course material dialogs use native modals without the scrolling keyboard-aware layout available in KeyboardForm. Short screens, a keyboard or larger text can put the final action out of reach. Root safe-area padding does not protect a separate native modal. Exact devices affected need a render check. |
| D7 | Low | Root layout renders null while fonts load, starts every mount in light mode and keeps theme selection only in memory. A cold launch after selecting dark restores light. A visible blank frame or flash needs device confirmation. The two clipboard confirmation timers also survive screen unmount. |
| D8 | Medium | Profile logout replaces just the top route. The stack has no central session gate and other signed-in screens can remain underneath it. Check system Back after logging out from a multi-screen history, including whether stale account details reappear. |

## E. Silent errors

| ID | Impact | Sites and consequences |
|---|---|---|
| E1 | High | Session deletion errors disappear at app/index.js:26, login.js:35 and profile.js:43, 127 and 144. Logout can navigate to Login with the original token still stored, and restore can sign the person straight back in. The replacement-token save failure at profile.js:126 also redirects without explaining why. |
| E2 | Medium | Home drops dashboard, lecturer-task and admin-queue errors at home.js:61, 87 and 94. Counts can silently become zero or remain stale. Browse, Tasks, Materials, Manage users and Profile each ignore non-auth refresh errors after the first successful load. |
| E3 | Medium | create-course.js:86 and course/[id].js:170 suppress clipboard failures (B2). privateVideoService.js:19 hides a failed cleanup after a rejected upload, so the manager sees only the upload failure and may have a leftover record. |
| E4 | Low | course/[id].js:109 drops recent-course writes. home.js:66 converts failed reads into an absent recent course. The first course can be presented as recent. _layout.js:31 drops failure to read the reduced-motion preference and its capture fallback also has no diagnostic. |
| E5 | High | quizDraftStorage.js:13, 21 and 29 silently drop draft read, save and cleanup failures (D1). Separate unavailable storage from the normal absence of a draft. |
| E6 | Medium | Splash suppresses all session-check errors except special handling for 401. The person gets onboarding regardless of whether a server outage or storage failure interrupted restoration (A3/C3). |

The literal empty promise catches are all listed in E1–E4. A catch that forwards the original document request error, displays a viewer error, or rejects an invalid URL is already handling the failure.

## F. Design and accessibility

The comparison uses the blue palette specified in the design guide's explicit colour rules, its 44 × 44 minimum, 22–24 card radius and its Inter/JetBrains Mono typography. The guide also contains older warm-orange wording. The shipped core palette, bundled fonts, 20-point page margins, 24-point cards and SVG icons already match much of the design.

| ID | Impact | Finding and evidence |
|---|---|---|
| F1 | Medium | Undersized controls include the material browser's 38-point history and reload controls, the 38-point course code Copy control, the 40-point create-quiz and approvals refresh controls, the 42-point user filters/status controls, and the 34–36-point small actions in CourseMaterialsSection. Profile also defines a 36-point dismiss control. Check effective bounds including text links and hit padding. The decorative icon inside a larger button is not its touch target. |
| F2 | Medium | The PDF viewer's own toolbar, background and typography are fixed to light colours and the system font in pdfViewerHtml.js. Changing app theme updates the header, leaving the viewer controls light. The document page can keep its original colours. |
| F3 | Low | The common button busy indicator is white on sky blue (about 2.3:1 before disabled opacity). Some light glass outlines use nearly white on white rather than the specified dark hairline. Navigation icons vary from the specified 1.7 stroke. Status colours include green/red. Preserve a readable label and icon for status in either theme. |
| F4 | Medium | Register shows six characters, uppercase and number indicators. Submit enforces six characters and matching passwords, but allows lowercase-only passwords. Design 05 shows eight characters. Align the displayed rules and actual acceptance without disrupting existing accounts. |
| F5 | Low | Course creation uses text inputs for semester and year where the lecturer/admin designs show choices. Student Home spacing uses a 14-point content gap, while the guide calls for larger section separation. These are visual differences, not backend failures. |

### Screen-by-screen design coverage

| Design | Current behaviour and difference |
|---|---|
| 01 Splash | Animated artwork, wordmark and theme switch are present. Entry tap and cold start are B4/D7. |
| 01b Get started | Welcome art, copy and bottom action are present. Back history is covered in C7. |
| 02 Login / 03 Login error | Basic form and error banner are present. The design separates offline recovery from credential errors. Saved-login recovery and the startup race are C3/D4. |
| 04 Forgot password | The app uses the backend's emailed code and new-password form. The reference depicts an emailed link. Preserve the functioning code flow. |
| 05 Register | Both roles and password confirmation exist. Password guidance differs (F4). |
| 06 Pending approval | Status, return action and dialog exist. The reference number is sample content (B6). |
| 08 Student home | Course cards and spotlight exist. The spotlight promises a module regardless of its content (B3). |
| 09 Browse / 10 Enrol | Search, filters and dedicated enrolment screen exist. A real key submission and success actions are wired. Initial load and later refresh differ in recovery (C2/E2). |
| 11 Course detail | Role-specific materials and course content are wired. Roster recovery, Copy and small actions are C2/B2/F1. |
| 13 Video settings | The app exposes speed and audio settings. The reference also depicts quality, named caption tracks and chapters. Those require media support and are outside a stability-only change. |
| 14 PDF preview | Download, navigation and rendering exist. The surrounding viewer controls ignore theme (F2). |
| 15 Profile | Photo, name, password and logout actions exist. Keyboard reachability and session cleanup are D6/E1. |
| 16 Lecturer home / 17 My courses | Review and course shortcuts exist. Failed counts and stale course lists can look current (C4/E2). |
| 18 Lecturer create / 23 Admin create | Role-specific assignment of a lecturer is present. Settings failure, Copy and term controls are C2/B2/F5. |
| 19 Manage course materials | Upload/edit controls and module groups exist. Switching courses during a request, modal sizing and small actions are D2/D6/F1. |
| 20 Assignment submission | The reference advertises PDF/ZIP/PY, 20 MB. The actual upload middleware accepts PDF/Word/PowerPoint up to 10 MB. Keep the actual contract visible. Review failures are C8. |
| 21 Timed quiz | Key, timer, answer options and result exist. Draft recovery and submission retry fail (D1/B1). |
| 22 Admin courses / 22a Admin home | Course filters, management links, statistics and approvals queue exist. Counts can disagree or disappear (A11/E2). |
| 24 Admin users | Filter, create and edit controls exist. Refresh failures and undersized controls are E2/F1. |

Tasks, Downloads, external-link viewer, private video, quiz editor/results, quiz list and lecturer approvals also received a source review using the common design rules. They have no separate matching screen folder. The PDF/quiz/assignment flows span multiple components or routes. Rendered contrast over imagery, text scaling, exact spacing, keyboard overlap, safe areas and transition timing remain device checks. The static comparison cannot certify all rendered text at 4.5:1.

## Baseline and next checkpoint

- Mobile Expo lint passed with environment-file loading disabled. The mobile Node suite passed 8 tests and native Jest passed 27. The backend passed all 18 existing tests when invoked directly.
- The documented bare TypeScript check prints compiler help and exits 1. The mobile JavaScript project has no tsconfig.json. No configuration was added during the audit.
- No live service, user record, environment file or secret was used. Full register/login, enrolled student, lecturer grading, pending lecturer approval, admin management, password email and logout journeys still require a disposable test environment. Original-device comparisons have no separate target in this project.
- Phase 2 can start with startup validation, a database-aware health response, the test entry point and correct error classification. Backend verification should include valid credentials during a database outage, bad public credentials, each role, missing settings and disconnected health.

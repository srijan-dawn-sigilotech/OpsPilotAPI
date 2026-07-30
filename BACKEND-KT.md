# OpsPilot Backend — Complete Knowledge Transfer Guide

> **Purpose:** This is the single, self-contained KT document for the OpsPilot NestJS backend. It is written in two layers: plain-language explanations for product, QA, support, and new team members, followed by implementation details for developers.

> **Repository basis:** Documentation reflects the code currently present under `src/`. Existing unstashed changes were not considered.

---

## Table of contents

1. [What this backend does](#1-what-this-backend-does)
2. [Quick-start mental model](#2-quick-start-mental-model)
3. [Architecture](#3-architecture)
4. [Application startup and request lifecycle](#4-application-startup-and-request-lifecycle)
5. [Users, companies, and roles](#5-users-companies-and-roles)
6. [Authentication and authorization](#6-authentication-and-authorization)
7. [Core business model](#7-core-business-model)
8. [Complete API reference](#8-complete-api-reference)
9. [Service-by-service operation reference](#9-service-by-service-operation-reference)
10. [Simulation workflow](#10-simulation-workflow)
11. [Execution workflow](#11-execution-workflow)
12. [Attachments and files](#12-attachments-and-files)
13. [Notifications, email, and SMS](#13-notifications-email-and-sms)
14. [AI copilot](#14-ai-copilot)
15. [Database and migrations](#15-database-and-migrations)
16. [Configuration and secrets](#16-configuration-and-secrets)
17. [Errors, validation, and data safety](#17-errors-validation-and-data-safety)
18. [Testing, deployment, and troubleshooting](#18-testing-deployment-and-troubleshooting)
19. [Change-impact guide](#19-change-impact-guide)
20. [KT checklist](#20-kt-checklist)

---

## 1. What this backend does

OpsPilot helps an organization define and run operational procedures.

Imagine a procedure for releasing software, responding to an incident, or onboarding a customer:

- A **runbook** is the complete procedure.
- A **stage** is a major phase of that procedure.
- A **task** is an individual piece of work inside a stage.
- A **gate** is a decision or approval checkpoint.
- A **commander** manages the procedure.
- An **operator** performs assigned tasks.
- **Simulation** rehearses the procedure.
- **Execution** runs the real procedure.

The backend is responsible for storing these objects, enforcing who may do what, moving the procedure through its states, sending alerts, storing files, and recording what happened.

### Who uses it?

| Person | Simple description | Typical backend permissions |
|---|---|---|
| Administrator | Owns the company setup and users | All management actions; can create users |
| Commander | Designs and manages operational runbooks | Creates and manages runbooks, tasks, gates, simulations, and executions |
| Operator | Performs assigned operational work | Views assigned work and starts/blocks/completes permitted tasks |

---

## 2. Quick-start mental model

### One request, in plain language

When a user clicks a button in the frontend:

1. The frontend sends an HTTP request to the backend.
2. The backend checks the login token.
3. It checks the user’s role and company ownership.
4. It checks that the request fields are valid.
5. A controller receives the request and calls a service.
6. The service applies business rules and reads/writes PostgreSQL.
7. Related systems may be called: Azure Blob Storage, email, SMS, or Azure OpenAI.
8. The backend sends a JSON response or file stream back to the frontend.

### The most important relationship

```text
Company
  └── Users
        └── Runbooks created/managed by users
              └── Stages
                    ├── Tasks → may depend on another task
                    └── Gates → approvals/decision points
```

### Simulation versus execution

| Concept | Meaning | Data that changes |
|---|---|---|
| Simulation | A safe rehearsal | `simStatus`, simulation feedback, simulation completion time, simulation gate state |
| Execution | The live operational run | task/gate execution status, start/end time, actual duration, outputs, pause state |

They use similar progression ideas but separate state fields. Completing a simulation must not be mistaken for completing the real runbook.

---

## 3. Architecture

### Architecture style

This is a **NestJS modular monolith**:

- **NestJS** provides the application framework, dependency injection, routing, guards, and modules.
- **Modules** group related code by business capability.
- **Controllers** are the HTTP entry points.
- **Services** contain business behavior.
- **DTOs** define and validate incoming request data.
- **Entities** describe database tables and relationships.
- **Repositories** are TypeORM database access objects.
- **Guards** protect endpoints.
- **Adapters** connect the application to external services.

It is one deployable backend, but it is not one large undifferentiated file. Each feature has a boundary and can be understood independently.

### High-level flow

```text
Client / browser
      │
      ▼
NestJS HTTP server (/api)
      │
      ├── ValidationPipe
      ├── JWT guard
      ├── Roles guard
      ▼
Controller
      │
      ▼
Service / business rules
      │
      ├── TypeORM repositories ── PostgreSQL
      ├── Attachment service ─── Azure Blob Storage
      ├── Mail service ───────── SMTP/mail provider
      ├── Messages service ───── SMS provider
      ├── AI service ─────────── Azure OpenAI-compatible API
      ├── Notification service ─ database notifications
      └── Activity log service ─ audit history
```

### Source layout

| Folder | Responsibility |
|---|---|
| `src/auth` | Login, company creation, registration, JWT, current user, roles |
| `src/users` | User profile edits and company user lists |
| `src/company` | Company entity/tenant relationship |
| `src/roles` | Role entity and role relationship |
| `src/runbook` | Runbook lifecycle, schedules, publishing, templates |
| `src/stage` | Stage lifecycle and hierarchy |
| `src/task` | Task lifecycle, assignments, dependencies, attachments |
| `src/gate` | Gate lifecycle and assignments |
| `src/simulation` | Rehearsal state machine |
| `src/execution` | Live operation state machine |
| `src/attachments` | File metadata and Azure Blob Storage |
| `src/notifications` | User notifications, read state, cursors |
| `src/activity-log` | Audit trail |
| `src/mail` | Email templates and sending |
| `src/messages` | SMS sending |
| `src/password` | Temporary and reset passwords |
| `src/ai` | AI chat, usage limits, AI runbook generation |
| `src/enums` | Shared persisted/workflow values |
| `src/migrations` | Explicit database schema changes |

---

## 4. Application startup and request lifecycle

### Startup: `src/main.ts`

When the process starts, `bootstrap()`:

1. Creates the Nest application from `AppModule`.
2. Uses verbose logs outside production and error/warning logs in production.
3. Adds the global prefix `api`; therefore `@Controller('tasks')` becomes `/api/tasks`.
4. Enables a global `ValidationPipe` with:
   - `whitelist: true`: only declared DTO fields are accepted.
   - `transform: true`: strings can be converted to numbers/booleans where DTO metadata permits.
   - `forbidNonWhitelisted: true`: unexpected fields cause an error instead of being silently accepted.
   - implicit conversion enabled.
5. Accepts JSON and URL-encoded bodies up to 10 MB.
6. Creates Swagger documentation at `/docs` for the configured environments.
7. Enables CORS and exposes `content-disposition`, required for file responses.
8. Listens on the numeric `PORT` environment variable.

### Root application module: `src/app.module.ts`

`AppModule` loads:

- global configuration from `.env`;
- Nest scheduling;
- PostgreSQL TypeORM connection;
- compiled entity files under `dist/**/*.entity.js`;
- compiled migrations under `dist/migrations/**/*.js`;
- all business modules listed above.

Database synchronization is disabled. The application does not automatically redesign the database from TypeScript entities; migrations are the controlled source of schema changes.

### Endpoint URL rule

Every route in this document includes its controller path. The real URL is:

```text
/api + controller path + method path
```

Example: `@Controller('tasks')` + `@Get(':id')` becomes `GET /api/tasks/:id`.

---

## 5. Users, companies, and roles

### Tenant model

A company is the tenant boundary. Users and files are associated with a company. Business queries commonly filter through the current user’s company, preventing one company from seeing another company’s data.

### Company entity

The `companies` table is represented by `Company` and is related to:

- many users;
- many attachments.

Company creation is performed through `AuthService.createCompany`; there is no separate company controller.

### User entity

The `users` table contains:

- `userId`: primary key;
- unique `email`;
- nullable hashed `password`;
- `isTempPass`: whether the user still has a temporary password;
- `username`;
- optional ISO-style `countryCode`;
- optional E.164-style `phoneNumber`;
- eager `role` relation;
- eager `company` relation;
- creation/deletion fields;
- `unreadNotificationCount` denormalized counter;
- relationships to created/assigned runbooks, stages, tasks, gates, files, notifications, and AI usage.

### User API

#### `PATCH /api/users`

- **Guard:** JWT + role guard.
- **Roles:** `ADMIN`, `COMMANDER`.
- **Input:** `EditUserDetailsDto`.
- **Operation:** updates the current user’s username and/or phone information.
- **Validation:** country code and phone number must be provided together; country code must be two uppercase letters; phone must be E.164 format.
- **Result:** safe user projection plus success message.

#### `GET /api/users?companyId=123`

- **Guard:** JWT + `ADMIN`/`COMMANDER`.
- **Operation:** returns users belonging to the requested company ID.
- **Returned fields:** user ID, email, username, creation date, and role name.
- **Use:** user onboarding and assignment dropdowns.

#### `GET /api/users/commanders`

- **Guard:** JWT + `ADMIN`/`COMMANDER`.
- **Operation:** derives the current user’s company and returns only `ADMIN` and `COMMANDER` users.

---

## 6. Authentication and authorization

### Authentication flow

1. A user logs in with email/password.
2. The auth service finds the user and compares the submitted password with the bcrypt hash.
3. A JWT is issued.
4. The client sends it as `Authorization: Bearer <token>`.
5. `JwtAuthGuard` and `JwtStrategy` validate it and make the user identity available to controllers.

### Authorization flow

`Roles()` adds required roles to route metadata. `RolesGuard` reads that metadata and compares it with the authenticated user’s eager role relation. A valid login is not enough when the role is not permitted.

### Auth API

#### `POST /api/auth/create-company`

Public onboarding endpoint. Creates the company and initial account using `CompanyRegisterDto`. The service hashes the password, creates the tenant/user records, and triggers company-created messaging where configured.

#### `POST /api/auth/register`

- **Guard:** JWT + `ADMIN`.
- **Input:** `RegisterDto`.
- **Operation:** creates a user under the logged-in administrator’s company.
- **Important rule:** the caller’s company is the tenant boundary; a caller cannot register a user in an arbitrary company.

#### `POST /api/auth/login`

- **Public.**
- **Input:** `LoginDto`.
- **Operation:** validates credentials and returns authentication data.
- **Failure:** invalid credentials are rejected rather than exposing whether a specific account exists.

#### `GET /api/auth/me`

- **Guard:** JWT.
- **Operation:** returns the currently authenticated user’s profile/safe identity.

### Password API

#### `POST /api/password/temporary-password`

Accepts an email, generates a temporary password, bcrypt-hashes it, marks the user as temporary-password state, and sends the temporary-password email/message.

#### `POST /api/password/reset-password`

- **Guard:** JWT.
- **Input:** `ResetPasswordDto`.
- **Operation:** changes the current user’s password, hashes the replacement, clears the temporary-password flag, and sends password-changed notification.

---

## 7. Core business model

### Runbook

A runbook is the root procedure. It stores name, description, status, creator, optional commander, scheduling timestamps, execution pause state, deletion state, and relationships to stages, tasks, gates, and notifications.

### Stage

A stage is a phase inside a runbook. It has a status, simulation status, creator, optional assignee, deletion fields, and child tasks/gates.

### Task

A task is actionable work. It stores:

- name, description, department;
- parent runbook and stage;
- task status;
- optional assignee;
- estimated and actual duration;
- start/end timestamps;
- optional dependency type and dependency task;
- simulation status, feedback, completion date;
- attachment IDs;
- desired output, feedback output, and output attachment IDs;
- creator/modifier audit fields;
- soft-delete fields.

### Task dependency

A task may depend on another task. `TaskDependencyEnum` contains dependency types such as `FINISH_TO_START` and `START_TO_START`. The service rejects:

- missing dependency task when a dependency type is selected;
- dependency on the same task;
- dependency on a missing task;
- cyclic dependencies.

### Gate

A gate is a checkpoint/decision. It stores a name, description, decision maker, runbook/stage relationships, execution status, simulation status, assignment, creator, and deletion fields.

### Shared status tables/enums

The repository uses seeded lookup tables for runbook, stage, task, gate, and dependency values and TypeScript enums for validation and state transitions. Persisted enum changes require a migration and coordination with frontend expectations.

---

## 8. Complete API reference

All protected routes require a valid bearer JWT. Unless noted, management routes allow `ADMIN` and `COMMANDER`; routes explicitly marked operator-accessible also allow `OPERATOR`.

### 8.1 Runbooks

#### `POST /api/runbooks`

Creates a runbook from `CreateRunbookDto`. The service validates the creator/company context, creates the parent record with its initial status, and records the business event.

#### `GET /api/runbooks?status=...`

Filters runbooks visible to the current user/company. An optional status reduces the result set.

#### `GET /api/runbooks/assigned-runbooks?status=...`

Returns runbooks assigned to or relevant to the current user, optionally filtered by status.

#### `POST /api/runbooks/schedule`

Schedules a runbook using `ScheduleUpcomingDto`. The service validates the date and user ownership/context.

#### `GET /api/runbooks/status-count`

Returns counts grouped by runbook status for the current user/company. This powers dashboard summary cards.

#### `GET /api/runbooks/get-templates`

Returns templates available to the current user/company.

#### `PATCH /api/runbooks/:id/publish`

Publishes a runbook after applying the service’s state/ownership checks. Publishing makes the procedure available for subsequent use.

#### `PATCH /api/runbooks/:id/create-template`

Creates a reusable template from a runbook. The template relation is stored separately from the active runbook.

#### `PATCH /api/runbooks/:id/use-template`

Uses a template to create/populate a runbook structure for the current user.

#### `GET /api/runbooks/:id`

Loads one runbook with the related hierarchy required by the frontend and workflow screens. Missing or inaccessible records are rejected.

#### `PUT /api/runbooks/:id`

Updates runbook fields through `UpdateRunbookDto`, preserving creator/tenant rules and recording modification information.

#### `DELETE /api/runbooks/:id`

Soft-deletes the runbook. Child stage/task/gate relationships use configured soft-remove cascade behavior.

### 8.2 Stages

#### `POST /api/stages`

Creates a stage under a runbook using `CreateStageDto`. The parent runbook and status are validated, and the creator is recorded.

#### `GET /api/stages?runbookId=123&status=...`

Returns stages for a runbook, optionally filtered by stage status.

#### `GET /api/stages/:id`

Returns one stage for a user who can access its parent runbook.

#### `PUT /api/stages/:id`

Updates stage name, description, status/assignment fields supported by `UpdateStageDto`.

#### `DELETE /api/stages/:id`

Soft-deletes a stage and its configured child relationships.

### 8.3 Tasks

#### `POST /api/tasks`

- **Content type:** multipart form data.
- **Files:** task attachments.
- **Body:** `CreateTaskDto`.
- **Operation:** validates the stage, optional assignee, status/dependency references, creates the task, uploads files, and stores attachment IDs.

#### `GET /api/tasks`

Filters tasks using `FilterTaskDto`: required `runbookId`, optional `stageId`, task status, assignee, dependency type, and department.

#### `GET /api/tasks/my-tasks?runbookId=123`

Returns tasks assigned to the current user for a runbook. This is available to all three roles.

#### `PATCH /api/tasks/assign-user`

Uses `AssignTaskDto` (`taskId`, `assigneeId`) to assign a task after validating the assignee and caller’s authority.

#### `GET /api/tasks/:id/dependency-options`

Returns candidate tasks that can be selected as dependencies, distinguishing safe/acyclic options from invalid cyclic options.

#### `GET /api/tasks/:id/same-department`

Returns tasks in the same department context to help assignment or dependency selection.

#### `PATCH /api/tasks/:id/multiple-assign`

Assigns eligible same-department tasks through the service’s batch-assignment logic.

#### `GET /api/tasks/:id`

Returns a task and its relevant relations.

#### `PUT /api/tasks/:id`

- **Content type:** multipart form data.
- **Body:** partial task fields plus optional `attachmentsToRemove`.
- **Operation:** validates ownership, stage moves, status, assignee, dependency acyclicity, attachment deletion ownership, new uploads, and audit logging.

#### `DELETE /api/tasks/:id`

Marks the task deleted, records modifier information and audit log, then performs the configured soft removal.

### 8.4 Gates

#### `POST /api/gates`

Creates a gate under a runbook/stage using `CreateGateDto`.

#### `GET /api/gates`

Filters gates using `FilterGateDto` and current-user/company context.

#### `PATCH /api/gates/assign-user`

Uses `AssignGateDto` to assign a gate to a user after validation.

#### `GET /api/gates/:id`

Loads one gate.

#### `PUT /api/gates/:id`

Updates a gate using `UpdateGateDto`; status, relationship, assignment, and descriptive changes are checked by the service.

#### `DELETE /api/gates/:id`

Soft-deletes the gate and records the change.

### 8.5 Simulation

#### `POST /api/simulation/:id/start`

Starts simulation for a runbook, validates that it can be simulated, initializes eligible stages/tasks/gates, and activates the first work.

#### `POST /api/simulation/:id/stop`

Stops simulation for a runbook and records the stopped state.

#### `GET /api/simulation/:id`

Returns simulation state for the runbook hierarchy.

#### `GET /api/simulation/my-tasks`

Returns simulation tasks assigned to the current operator/user.

#### `POST /api/simulation/complete-task`

Uses `TaskSimulationDto` to record task simulation feedback/completion. Dependents may be unlocked and stage/runbook completion recalculated.

#### `POST /api/simulation/complete-gate`

Uses `GateSimulationDto` to update a gate’s simulation status and then recalculates progression.

### 8.6 Execution

#### `POST /api/execution/:id/start`

Starts live execution of a runbook. The service initializes execution state and activates the first eligible stage/work item.

#### `POST /api/execution/:id/stop`

Stops execution and prevents further live progression until a supported restart/reset path is used.

#### `POST /api/execution/:id/pause`

Changes the runbook pause flag. Pause is a runbook-level state used by execution logic.

#### `GET /api/execution/:id`

Returns the execution view for a runbook.

#### `GET /api/execution/my-tasks`

Returns live execution work for the current operator. Available to all roles.

#### `POST /api/execution/start-task/:id`

Starts a task, records start time, and validates that the task is eligible for the current user/state.

#### `POST /api/execution/activate-task/:id`

Restarts or activates a blocked task according to execution rules. Available to all roles where permitted.

#### `POST /api/execution/block-task`

Uses `BlockTaskDto` to block a task and store feedback explaining why work cannot proceed.

#### `POST /api/execution/complete-task`

- **Content type:** multipart form data.
- **Body:** `CompleteTaskDto`.
- **Files:** optional output/supporting attachments.
- **Operation:** records feedback/output, actual duration/end time, attachment output, completion state, notifications, and next-step progression.

#### `POST /api/execution/complete-gate`

Uses `CompleteGateDto` to update a live gate and continue progression when the gate allows it.

### 8.7 Attachments

#### `POST /api/attachments/upload`

Accepts up to 10 multipart files under `files` plus `UploadAttachmentsDto`. Files are uploaded to Azure Blob Storage and attachment metadata is stored in PostgreSQL.

#### `GET /api/attachments/:fileId/preview`

Finds the attachment, opens a blob stream, sets the stored MIME type and `Content-Disposition: inline`, then pipes the stream to the response.

### 8.8 Notifications

#### `POST /api/notifications`

Creates a notification and recipient records from `CreateNotificationDto`.

#### `GET /api/notifications?isRead=false&cursor=123`

Returns user notifications, optionally filtered by read state and cursor for pagination.

#### `GET /api/notifications/sync`

Synchronizes notification state for the current user, including the unread count.

#### `PATCH /api/notifications/read-all`

Marks all current-user notifications as read.

#### `DELETE /api/notifications/delete-all-read`

Deletes/removes all read notifications for the current user.

#### `PATCH /api/notifications/:id/read`

Marks one recipient notification row as read after verifying it belongs to the current user.

#### `DELETE /api/notifications/:id`

Deletes one recipient notification after ownership validation.

### 8.9 Activity logs

#### `GET /api/activity-logs/runbook/:runbookId`

Returns newest-first audit entries for a runbook. Metadata is intentionally removed from this response projection; internal metadata is still stored for audit/debugging.

### 8.10 AI

#### `POST /api/ai/chat`

- **Roles:** `ADMIN`, `COMMANDER`.
- **Body:** `{ "prompt": "...", "runbookId": 123 }`; `runbookId` is optional.
- **Operation:** validates daily usage, loads optional runbook context, constructs the prompt from `runbook.prompt.md`, calls the configured OpenAI client, parses JSON, dispatches recognized actions, increments usage, and returns the result.

### 8.11 Mail and messages

#### `POST /api/mail/send-temp-password-mail`

Sends a temporary-password email using `TempPasswordDto`.

#### `POST /api/mail/send-task-activated-mail`

Sends a task simulation/activation email using `TaskSimulationDto`.

#### `POST /api/messages/temp-password`

Sends a temporary-password SMS using `SendTempPasswordSmsDto`.

#### `POST /api/messages/task-activated`

Sends an activation SMS using `SendTaskActivatedSmsDto`.

### 8.12 Root endpoint

#### `GET /api`

Calls `AppService.getHello()` and returns the basic application greeting/health-style response.

---

## 9. Service-by-service operation reference

This section explains what each service method does and why it exists. Methods marked **private** are internal helpers, not HTTP APIs.

### 9.1 `AuthService`

| Function | Operation |
|---|---|
| `createCompany(dto)` | Creates a company and initial admin account; hashes credentials and establishes tenant ownership. |
| `register(dto, userId)` | Creates a user in the logged-in administrator’s company. |
| `login(dto)` | Finds the account, compares bcrypt password, and creates the login token/result. |
| `aboutMe(userId)` | Loads the current user and returns a safe profile. |

### 9.2 `PasswordService`

| Function | Operation |
|---|---|
| `generateTemporaryPassword(email)` | Finds the account, creates a temporary credential, hashes it, marks temporary state, and triggers messaging. |
| `resetPassword(userId, dto)` | Validates the replacement, hashes it, updates the account, clears temporary state, and sends confirmation. |

### 9.3 `UsersService`

| Function | Operation |
|---|---|
| `editUserDetails(dto, userId)` | Requires phone country code and phone number together; updates profile fields and returns a safe projection. |
| `getUsersByCompanyId(companyId)` | Query-builder projection for company users and roles. |
| `getCommandersByCompanyId(companyId)` | Same projection limited to `COMMANDER` and `ADMIN`. |

### 9.4 `RunbookService`

| Function | Operation |
|---|---|
| `create(dto, userId)` | Creates a runbook with initial status and creator context. |
| `assignedRunbooks(userId, status?)` | Finds runbooks assigned/relevant to a user, optionally by status. |
| `countRunbooksByStatus(userId)` | Produces dashboard counts grouped by status. |
| `filter(userId, status?)` | Lists runbooks visible to the user/company and applies optional status filter. |
| `findOne(runbookId, userId)` | Loads a runbook and related hierarchy with access checks. |
| `scheduleRunbook(runbookId, startDate, userId)` | Sets upcoming scheduling data after validation. |
| `activateUpcomingRunbooks()` | Scheduled/background operation that activates runbooks whose time has arrived. |
| `publish(runbookId, userId)` | Moves a runbook into its published/available lifecycle state. |
| `getTemplates(userId)` | Lists templates available to the user/company. |
| `createTemplate(runbookId, userId)` | Stores a runbook as a reusable template. |
| `useTemplate(runbookId, userId)` | Creates/uses a runbook from template data. |
| `update(runbookId, dto, userId)` | Updates editable fields after access and state checks. |
| `remove(runbookId, userId)` | Soft-deletes the runbook and cascaded child records as configured. |

### 9.5 `StageService`

| Function | Operation |
|---|---|
| `create(dto, userId)` | Creates a stage under a valid runbook. |
| `filter(userId, runbookId, status?)` | Lists stages for a runbook with optional status filter. |
| `findOne(stageId, userId)` | Loads one accessible stage. |
| `update(stageId, dto, userId)` | Updates stage details/status/assignment fields. |
| `remove(stageId, userId)` | Soft-deletes the stage and configured children. |
| `restore(stageId)` | Restores a soft-deleted stage where supported. |

### 9.6 `TaskService`

| Function | Operation |
|---|---|
| `create(files, dto, userId)` | Validates stage/assignee/dependency, saves task, uploads optional files, stores attachment IDs, and logs the event. |
| `filter(filter, userId)` | Applies runbook/stage/status/assignment/dependency/department filters. |
| `getAssignedTasks(runbookId, userId)` | Finds work assigned to the current user in a runbook. |
| `getDependencyOptions(taskId, userId)` | Calculates safe acyclic dependency choices and identifies cyclic candidates. |
| `getSameDepartmentTasks(taskId, userId)` | Finds comparable department tasks for selection/assignment. |
| `assignTask(taskId, assigneeId, userId)` | Validates target user and assigns one task. |
| `assignSameDepartmentTasks(taskId, userId)` | Performs the multiple/same-department assignment workflow. |
| `findOne(taskId)` | Loads task data and relations. |
| `update(files, taskId, dto, userId)` | Handles partial updates, stage moves, status, assignee, dependency validation, old attachment deletion, new upload, and audit log. |
| `remove(taskId, userId)` | Marks deleted, records modifier, writes audit log, and soft-removes. |

### 9.7 `GateService`

| Function | Operation |
|---|---|
| `create(dto, userId)` | Creates a gate under a valid runbook/stage. |
| `filter(dto, userId)` | Lists gates using filter fields and user/company context. |
| `findOne(gateId)` | Loads one gate. |
| `assignGate(gateId, userId, assigneeId)` | Validates and changes gate assignment. |
| `update(gateId, dto, userId)` | Updates gate details and state fields. |
| `remove(gateId, userId)` | Soft-deletes the gate and records the event. |

### 9.8 `SimulationService`

| Function | Operation |
|---|---|
| `startSimulation(runbookId, userId)` | Validates and starts rehearsal; activates eligible first work. |
| `stopSimulation(runbookId, userId)` | Stops the rehearsal. |
| `resetSimulation(runbookId, userId)` | Resets simulation state for another rehearsal. |
| `activateStage(stageId)` | Makes the next eligible stage active. |
| `sendTaskSimulationMail(task)` | Sends simulation task notification email. |
| `nextStage(stageId)` | Finds/activates the next stage when the current one is complete. |
| `completeTask(taskId, feedback, userId)` | Stores simulation feedback/completion and unlocks eligible dependents. |
| `unlockDependents(taskId)` | Finds tasks waiting on a completed task and unlocks them. |
| `recalculateStage(stageId)` | Re-evaluates stage status from child tasks/gates. |
| `updateGate(gateId, status, userId)` | Changes simulation gate state and triggers progression checks. |
| `checkSimulationEnd(runbookId)` | Determines whether all simulation work is complete. |
| `getSimulation(runbookId, userId)` | Builds the simulation view for a runbook. |
| `getOperatorSimulation(userId)` | Builds an operator’s assigned simulation work view. |

### 9.9 `ExecutionService`

| Function | Operation |
|---|---|
| `startExecution(runbookId, userId)` | Starts live operation and activates eligible work. |
| `stopExecution(runbookId, userId)` | Stops live operation. |
| `resetExecution(runbookId, userId)` | Resets execution state. |
| `pauseExecution(runbookId, userId)` | Toggles/updates runbook execution pause state. |
| `activateStage(stageId)` | Activates a stage for live work. |
| `activateTask(taskId, createdById)` | Activates a task in the live state machine. |
| `nextStage(currentStageId)` | Finds the next stage after current completion. |
| `startTask(taskId, userId)` | Records task start and checks eligibility. |
| `blockTask(taskId, feedback, userId)` | Blocks work and stores human-readable reason/feedback. |
| `restartBlockedTask(taskId, userId)` | Re-activates a blocked task when allowed. |
| `completeTask(files, dto, userId)` | Saves completion feedback/output/timing, attachments, notifications, and progression. |
| `recalculateStage(stageId)` | Derives stage execution state from tasks and gates. |
| `activateGate(gateId, createdById)` | Activates the next live gate. |
| `updateGate(gateId, status, userId)` | Completes/updates gate state and advances execution. |
| `resetNextStages(stageId, runbookId)` | Resets following stages when execution changes require it. |
| `checkExecutionEnd(runbookId)` | Determines whether live execution has ended. |
| `getExecution(runbookId, userId)` | Builds the commander/admin execution view. |
| `getOperatorExecution(userId)` | Builds the operator’s assigned live-work view. |

### 9.10 `AttachmentsService` and `AzureBlobService`

| Function | Operation |
|---|---|
| `uploadFiles(files, dto)` | Sends each file to blob storage, creates metadata rows, and returns IDs/preview URLs. |
| `getByEntity(entity, entityId)` | Finds files linked to a logical entity. |
| `getPreviewStream(fileId)` | Finds metadata and returns a readable stream plus MIME type. |
| `deleteFiles(fileIds)` | Deletes blobs and corresponding rows. |
| `validateOwnership(fileIds, entityId)` | Ensures files belong to the expected entity before removal. |
| `findByIds(fileIds)` | Bulk attachment lookup helper. |
| `uploadFile(file, tenantId)` | Azure adapter operation that creates the blob path and uploads content. |
| `deleteFile(blobPath)` | Azure adapter deletion. |
| `getFileStream(blobPath)` | Azure adapter read/stream operation. |

### 9.11 `NotificationsService`

| Function | Operation |
|---|---|
| `createNotification(dto)` | Creates notification content and recipient rows. |
| `getUserNotifications(userId, isRead, cursor?)` | Returns paginated recipient notifications by read state. |
| `markAsRead(nr_id, userId)` | Marks one recipient record read after ownership validation. |
| `markAllAsRead(userId)` | Marks all current-user notifications read. |
| `deleteNotification(nr_id, userId)` | Removes one user-specific notification. |
| `deleteAllReadNotifications(userId)` | Removes all read records for the user. |
| `syncNotifications(userId)` | Reconciles notification list/unread counter state. |

### 9.12 `ActivityLogService`

| Function | Operation |
|---|---|
| `log(input)` | Resolves the performer’s username and inserts the runbook/entity/action/message/metadata audit record. |
| `showActivityLog(runbookId)` | Returns newest-first records and intentionally excludes metadata from the public response. |

### 9.13 `MailService` and `MessagesService`

| Service function | Operation |
|---|---|
| `sendCompanyAccountCreatedMail(dto)` | Company/account welcome message. |
| `sendPasswordChangedMail(dto)` | Password-change confirmation. |
| `sendTempPasswordMail(dto)` | Temporary-password email. |
| `sendTaskSimulationMail(dto)` | Simulation task email. |
| `sendGateSimulationMail(dto)` | Simulation gate email. |
| `sendTaskExecutionMail(dto)` | Live task email. |
| `sendGateExecutionMail(dto)` | Live gate email. |
| `sendTempPasswordSms(dto)` | Temporary-password SMS. |
| `sendTaskSimulationSms(dto)` | Simulation task SMS. |
| `sendGateSimulationSms(dto)` | Simulation gate SMS. |
| `sendTaskExecutionSms(dto)` | Live task SMS. |
| `sendGateExecutionSms(dto)` | Live gate SMS. |

Private `sendMail(payload)` and `sendSms(payload)` centralize provider calls so individual business methods only prepare the appropriate template/message data.

### 9.14 `AiService`, `AiUsageService`, `RunbookGenerator`

| Function | Operation |
|---|---|
| `chat(userId, prompt, runbookId?)` | Main AI orchestration. |
| `buildRunbookContext(runbookId)` | Loads runbook, stages, tasks, dependencies, and gates into compact JSON context. |
| `generateContent(prompt)` | Calls Azure OpenAI with timeout and retry behavior. |
| `promptBuilder(prompt, context)` | Replaces placeholders in `runbook.prompt.md`. |
| `parseJson(response)` | Extracts and parses the outermost JSON object; invalid JSON raises a bad-request error. |
| `validateUsage(userId)` | Checks per-user and platform daily counts. |
| `incrementUsage(userId)` | Upserts today’s usage row and increments request count. |
| `createRunbookFromAI(aiResponse, createdById)` | Transactionally creates runbook, stages, gates, tasks, dependency links, and activity log. |

---

## 10. Simulation workflow

Simulation is a rehearsal of the runbook.

```text
Start simulation
      ↓
Activate first eligible stage
      ↓
Activate eligible tasks/gates
      ↓
Operator completes task or gate
      ↓
Store feedback and simulation status
      ↓
Unlock dependent tasks
      ↓
Recalculate stage
      ↓
More stages? ── yes ──> activate next stage
      │
      no
      ↓
Mark simulation complete
```

### Rules to remember

- A task waiting on a dependency should not become available early.
- Completing a task can unlock dependent tasks.
- A stage is recalculated from child work rather than simply trusting the client.
- Gate decisions influence progression.
- Simulation sends its own email/SMS messages and uses simulation fields.
- Stop/reset operations are distinct from completion.

---

## 11. Execution workflow

Execution is the live counterpart of simulation.

```text
Start runbook execution
      ↓
Activate stage
      ↓
Activate eligible task/gate
      ↓
Operator starts task
      ├── blocked → store feedback → restart later
      └── completed → store output/files/timing
      ↓
Recalculate stage
      ↓
Advance stage or complete gate
      ↓
Check runbook end
```

### Task execution states

1. **Eligible/activated:** task can be worked on.
2. **Started:** `startTime` is recorded.
3. **Blocked:** reason/feedback is recorded; the task waits for a restart.
4. **Completed:** end time, actual duration, feedback/output, and optional output files are saved.
5. **Dependent work:** tasks waiting on this task may become eligible.

### Execution side effects

Completing or changing live work can update stage/runbook status, send notifications, send email/SMS, create activity logs, and change the next active task or gate. A maintainer must consider all of these side effects when changing execution logic.

---

## 12. Attachments and files

### Why there are two storage locations

The file itself is stored in Azure Blob Storage. The database stores metadata and ownership information such as file ID, path, MIME type, size, tenant, entity type, entity ID, and uploader.

This separation allows the database to answer “which files belong to this task?” without storing large binary content in PostgreSQL.

### Upload behavior

1. Controller receives multipart files through Multer.
2. Maximum upload count on the general upload endpoint is 10.
3. Service determines tenant/entity ownership from DTO and current context.
4. Azure service uploads each blob.
5. Database rows are created.
6. IDs and preview URLs are returned.

### Preview behavior

The preview endpoint looks up a file row, obtains a stream from Azure, sets the stored MIME type and inline disposition, and pipes the stream to the HTTP response.

### Safety rules

- Validate entity and tenant ownership before deleting.
- Do not expose storage secrets or raw provider credentials.
- Keep database metadata and blob deletion consistent.
- When task attachments are replaced, validate removal ownership before deleting old files.

---

## 13. Notifications, email, and SMS

### Notifications

There are two database concepts:

- `notifications`: message/category and optional runbook/task/gate context.
- `notification_recipients`: one row per recipient, with read/deleted flags and read timestamp.

This allows one notification event to be delivered to multiple users while each user has an independent read state.

The user table also stores `unreadNotificationCount` as a denormalized counter for fast UI display. The notification sync logic keeps it aligned with recipient rows.

### Email

Handlebars templates under `src/mail/templates` cover:

- company created;
- temporary password;
- password changed;
- task/gate simulation;
- task/gate execution.

`MailService` prepares DTO data and routes it through a common mail-sending helper.

### SMS

`MessagesService` has separate public methods for temporary-password, simulation-task, simulation-gate, execution-task, and execution-gate messages. A private helper centralizes the actual SMS provider call.

---

## 14. AI copilot

### What it is for

The AI module gives administrators and commanders a conversational helper for generating or reviewing runbook content.

### AI request lifecycle

1. User sends `prompt` and optionally `runbookId`.
2. `AiUsageService.validateUsage()` checks user and platform daily limits.
3. If a runbook ID exists, `buildRunbookContext()` loads its stages, tasks, dependencies, and gates.
4. `promptBuilder()` inserts context and user prompt into `runbook.prompt.md`.
5. Azure OpenAI is called with the configured deployment.
6. Requests time out after 30 seconds.
7. HTTP 429/503 failures can be retried up to two times with increasing delay.
8. `parseJson()` extracts the JSON object from the model response.
9. Recognized `CREATE_RUNBOOK` action is sent to `RunbookGenerator`.
10. Usage is incremented after successful processing.

### AI runbook generation transaction

`RunbookGenerator.createRunbookFromAI()` uses a database transaction:

1. Creates the runbook.
2. Creates all stages and maps stage names to IDs.
3. Creates gates and connects them to stages/runbook.
4. Creates tasks without dependency IDs first.
5. Maps generated task names to IDs.
6. Resolves dependency task IDs in a second pass.
7. Saves dependency relationships.
8. Writes the AI-created activity log.
9. Commits everything together.

If the transaction fails, the partial hierarchy should not be committed.

### AI safety and operational notes

- The AI endpoint is role restricted.
- The AI response must follow the JSON contract expected by `RunbookGenerator`.
- Prompt changes can break generation even if TypeScript still compiles.
- Daily limits protect both individual accounts and platform cost.
- Secret keys and endpoint values belong only in environment configuration.

---

## 15. Database and migrations

### Database technology

- PostgreSQL is the database.
- TypeORM is the object-relational mapper.
- Entities use decorators such as `@Entity`, `@Column`, `@ManyToOne`, `@OneToMany`, indexes, and timestamp columns.
- `synchronize: false` means migrations must be applied explicitly.

### Main tables/entities

| Entity/table | Purpose |
|---|---|
| `companies` | Tenant/company records |
| `users` | Accounts and user relationships |
| `roles` | Role lookup records |
| `runbooks` | Procedure roots |
| `runbook_status` | Runbook status lookup |
| `runbook_templates` | Reusable runbook templates |
| `stages` | Runbook phases |
| `stage_status` | Stage status lookup |
| `tasks` | Actionable work |
| `task_status` | Task status lookup |
| `dependency` | Dependency type lookup |
| `gates` | Approval/decision checkpoints |
| `attachments` | File metadata |
| `notifications` | Notification content/context |
| `notification_recipients` | Per-user notification state |
| `activity_log` | Audit history |
| `ai_usage` | Daily AI usage counters |

### Migrations

Migrations under `src/migrations` create and evolve the above schema. They cover users, runbooks, activity logs, companies, roles, stages, tasks, gates, attachments, notifications, AI usage, status values, phone fields, temporary passwords, and refresh-token-related changes.

### Migration commands

```bash
# Development
npm run migration:run:local
npm run migration:revert:local
npm run migration:generate:local
npm run migration:create:local

# Compiled/production datasource
npm run migration:run
npm run migration:revert
```

Never manually change a production table to “make it work” without adding the corresponding migration. Never enable synchronization in production as a shortcut.

---

## 16. Configuration and secrets

The repository uses `.env` through `ConfigModule`. Exact secret values should not be copied into documentation.

### Configuration categories

| Category | Examples of required values |
|---|---|
| Server | `PORT`, `NODE_ENV`, `ENVIRONMENT` |
| Database | `POSTGRES_HOST`, `POSTGRES_PORT`, `POSTGRES_USERNAME`, `POSTGRES_PASSWORD`, `POSTGRES_DATABASE` |
| Passwords | `SALT_ROUNDS` |
| JWT | JWT secret/expiry settings used by auth configuration |
| Azure Blob | storage account/container/credential settings used by `AzureBlobService` |
| Mail | SMTP/provider host, port, credentials, sender |
| SMS | provider credentials and sender settings |
| Azure OpenAI | `AZURE_OPENAI_API_KEY`, `AZURE_OPENAI_ENDPOINT`, `AZURE_OPENAI_DEPLOYMENT` |
| AI limits | `AI_USER_DAILY_LIMIT`, `AI_PLATFORM_DAILY_LIMIT` |
| Public URLs | `BACKEND_URL` for attachment preview URLs |

### Environment behavior

- Swagger is exposed for local/dev/staging/prod environment names configured in `main.ts`.
- Database SSL is disabled only when `ENVIRONMENT=development`; otherwise it is enabled.
- Production logging is less verbose than non-production logging.

---

## 17. Errors, validation, and data safety

### Common exception meanings

| Exception | Plain-language meaning |
|---|---|
| `BadRequestException` | The request is malformed or violates a business rule. |
| `UnauthorizedException` | The user is not allowed to access or change that record. |
| `ForbiddenException` | The user is authenticated but a limit/permission blocks the action. |
| `NotFoundException` | The requested record or dependency does not exist. |

### Validation behavior

DTO validation rejects bad types, missing required fields, invalid enums, invalid numbers, invalid phone formats, and unexpected properties. Route IDs using `ParseIntPipe` must be numeric.

### Ownership checks

Many services compare the current user, company, creator, assignee, or parent relationship before allowing changes. This is important because a valid JWT alone does not grant access to every tenant’s data.

### Soft deletion

Runbooks, stages, tasks, gates, users, and other entities may use `isDeleted`, `deletedAt`, or TypeORM soft-delete behavior. “Deleted” usually means hidden from normal active queries, not physically erased immediately.

---

## 18. Testing, deployment, and troubleshooting

### Commands

```bash
npm install
npm run build
npm run start:dev
npm run start
npm run test
npm run test:watch
npm run test:cov
npm run test:e2e
npm run lint
npm run format
```

### Deployment sequence

1. Install dependencies.
2. Provide environment variables through the deployment secret/configuration system.
3. Build TypeScript into `dist`.
4. Run database migrations.
5. Start `dist/main`.
6. Confirm the service port is reachable.
7. Confirm `/api` and `/docs` behavior for the target environment.
8. Perform smoke tests for login, role access, CRUD, files, notifications, simulation, execution, and external providers.

### Troubleshooting guide

| Symptom | First checks |
|---|---|
| Application does not start | Node dependencies, TypeScript build, `PORT`, database connectivity, environment variable names |
| Database errors | Migration status, PostgreSQL credentials, SSL/`ENVIRONMENT`, compiled migration path |
| 401 response | Bearer token, JWT secret, token expiry, strategy payload |
| 403 response | User role, route `@Roles` metadata, tenant/ownership rule, AI daily limit |
| 400 response | DTO field names/types, enum spelling, unknown fields, integer query/route parameters |
| Missing files | Blob credentials, container/path, attachment row, tenant/entity ownership |
| No email/SMS | Provider credentials, sender, DTO payload, service logs |
| AI failure | endpoint/key/deployment, prompt JSON contract, rate limit, timeout, retryable status |
| Incorrect workflow state | task dependency, parent status, simulation vs execution fields, stage recalculation, soft-delete flags |

---

## 19. Change-impact guide

Before making a change, use this map:

| Change | Review these areas |
|---|---|
| Add a field | DTO, entity, migration, response projection, frontend contract |
| Change a status | enum, lookup seed migration, service transitions, filters, UI labels |
| Change task assignment | task service, users service, role guard, notifications, execution/simulation views |
| Change task dependency | dependency enum/entity, cycle validation, simulation unlock, execution activation |
| Change attachments | Multer config, task/execution DTOs, ownership validation, Azure adapter, CORS headers |
| Change notification | notification entities, unread counter, sync/read/delete paths, recipient creation |
| Change email/SMS | DTO, template/provider payload, mail/message service, calling workflow |
| Change AI output | prompt template, JSON parser, generator contract, transaction behavior, usage counting |
| Change authentication | JWT strategy/guard, current-user decorator, roles guard, every protected controller |
| Change database relation | both entities, foreign-key behavior, migration order, cascade/soft-delete behavior |

### Coding conventions for maintainers

- Keep controllers thin; put business rules in services.
- Validate ownership before mutating data.
- Use DTOs instead of accepting arbitrary request objects.
- Add a migration for every schema change.
- Add activity logs for important user-visible mutations.
- Consider notifications and external side effects when changing workflow methods.
- Preserve separate simulation and execution state.
- Avoid logging passwords, tokens, provider secrets, or sensitive file contents.

---

## 20. KT checklist

### For a non-technical stakeholder

- [ ] Understand that a runbook is a procedure made of stages, tasks, and gates.
- [ ] Understand the difference between simulation and live execution.
- [ ] Know which person is an administrator, commander, or operator.
- [ ] Know that notifications/audit logs explain what happened and who performed it.
- [ ] Know that attachments are stored separately from database records.

### For QA/support

- [ ] Test company creation, login, current-user profile, and temporary password.
- [ ] Test role restrictions for all three roles.
- [ ] Test runbook/stage/task/gate CRUD.
- [ ] Test task assignment and invalid/cyclic dependencies.
- [ ] Test file upload, preview, update, and removal.
- [ ] Test notification read, read-all, delete, delete-all-read, and sync.
- [ ] Test simulation start/stop/complete and dependency unlocking.
- [ ] Test execution start/pause/stop, task block/restart/complete, and gate completion.
- [ ] Test email, SMS, and AI failure paths.

### For developers

- [ ] Run `npm run build`.
- [ ] Read the relevant controller, service, DTO, entity, and migration before changing behavior.
- [ ] Check role and company ownership rules.
- [ ] Add/update migrations.
- [ ] Review activity, notification, mail, SMS, and attachment side effects.
- [ ] Run unit/e2e tests and review generated SQL/transaction behavior for data mutations.
- [ ] Confirm no secrets or unrelated unstashed changes are included in a commit.

---

## Final handoff summary

The safest way to understand this backend is to follow one complete business journey: create a company, register users, create a runbook, add stages/tasks/gates, assign operators, attach files, simulate the runbook, execute it live, observe notifications, and inspect the activity log. Every major feature in the repository participates in that journey, and the service layer is where the important rules—ownership, status transitions, dependencies, attachments, and side effects—are enforced.

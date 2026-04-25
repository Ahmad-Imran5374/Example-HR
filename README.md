# Time-Off Microservice

A production-grade Time-Off management microservice built with **NestJS + SQLite**.

## Overview

This microservice manages employee time-off requests and synchronizes balances with an external HCM system (Workday/SAP). It serves as a local cache with real-time and batch sync capabilities.

## Features

- **Time-Off Requests**: Create, approve, reject, and cancel time-off requests
- **Balance Management**: Track employee PTO balances across locations
- **HCM Integration**: Mock HCM service with configurable failure rates for testing
- **Real-time Sync**: Automatic balance validation with HCM on request creation
- **Batch Sync**: Replace entire balance datasets with conflict detection
- **Concurrency Protection**: Optimistic locking with version control
- **Swagger Documentation**: Auto-generated API docs at `/api`

## Architecture

```
src/
���── modules/
│   ├── employee/          # Employee management
│   ├── balance/           # Balance tracking and sync
│   ├── time-off/          # Time-off request CRUD
│   ├── sync-log/          # Sync operation logging
│   ├── hcm/               # Mock HCM simulator
│   ├── sync/              # Sync operations controller
│   └── webhook/           # HCM webhook handler
├── common/               # Shared decorators, filters, interceptors
└── config/                # Configuration files
```

## Data Models

### Employee

- id, name, email, employeeNumber, createdAt

### Balance

- id, employeeId, locationId, totalDays, usedDays, remainingDays, lastSyncedAt, version

### TimeOffRequest

- id, employeeId, locationId, startDate, endDate, daysRequested, status, reason, createdAt, updatedAt

### SyncLog

- id, type (REALTIME|BATCH), status, payload, response, errorMessage, createdAt

## API Endpoints

### Employees

- `POST /employees` - Create employee
- `GET /employees` - List all employees
- `GET /employees/:id` - Get employee by ID

### Time-Off

- `POST /time-off/request` - Create time-off request
- `GET /time-off` - List requests (optional: ?employeeId=)
- `GET /time-off/:id` - Get request by ID
- `PATCH /time-off/:id/approve` - Approve request
- `PATCH /time-off/:id/reject` - Reject request

### Balance

- `GET /balance/:employeeId/:locationId` - Get employee balance
- `POST /balance/sync/batch` - Batch sync balances

### Sync

- `POST /sync/hcm/realtime` - Trigger realtime sync
- `POST /sync/hcm/batch` - Trigger batch sync

### Webhook

- `POST /webhook/hcm/balance-update` - HCM balance update webhook

## Request Flow

1. Employee submits time-off request
2. System validates dates and checks for overlaps
3. System calls HCM API for validation
4. If HCM validates successfully → Request APPROVED
5. If HCM fails → Request marked PENDING_REVIEW (defensive fallback)
6. Balance is reserved upon approval

## Conflict Resolution

- **HCM Always Wins**: External HCM data takes precedence
- **Recalculation**: `remaining = HCM_total - used_local`
- **Version Control**: Optimistic locking prevents concurrent update issues

## Setup

```bash
# Install dependencies
npm install

# Build
npm run build

# Run in development
npm run start:dev

# Run in production
npm run start:prod

# Run tests
npm test

# Test with coverage
npm run test:cov
```

## Environment

- `PORT` - Server port (default: 4000)
- Database: SQLite (auto-created as `timeoff.db`)

## Swagger Documentation

Access Swagger UI at: `http://localhost:4000/api`

## Testing

Unit tests cover:

- TimeOffService validation and state management
- BalanceService reserve/release logic
- HcmSimulatorService mock behavior

## Mock HCM Service

The HcmSimulatorService simulates:

- Random failures (10% default rate)
- Delayed responses (100ms default)
- Data drift scenarios

Configure by modifying `failureRate` and `delayMs` properties.

## Edge Cases Handled

- Overlapping time-off requests
- HCM downtime with graceful degradation
- Partial sync failures
- Negative balance prevention
- Race conditions via pessimistic locking

## Tech Stack

- NestJS 11
- TypeORM with SQLite
- class-validator for DTOs
- Swagger for API documentation
- Jest for testing

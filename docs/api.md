
# DomBook REST API Documentation

## 1. Overview

DomBook REST API provides endpoints for managing dormitory resources and reservations.

Base URL:

`http://localhost:8080/api/`

The API uses JSON for requests and responses.

## 2. Authentication

The API uses JWT (JSON Web Token) authentication.

### Obtain token

**POST** `/api/token/`

Request body:

```json
{
    "username": "stanovalec",
    "password": "Stanovalec123!"
}
```

The response contains:
- `access` – access token
- `refresh` – refresh token

For protected endpoints, include the access token in the request header:

`Authorization: Bearer <access_token>`

### Refresh token

**POST** `/api/token/refresh/`

Request body:

```json
{
    "refresh": "<refresh_token>"
}
```

## 3. Resources

Resources represent shared dormitory equipment and spaces.

### List resources

**GET** `/api/resources/`

Returns all resources.

Authentication is not required.

### Retrieve a resource

**GET** `/api/resources/{id}/`

Returns details of a specific resource.

### Create a resource

**POST** `/api/resources/`

Manager authentication required.

Request body:

```json
{
    "name": "Pralni stroj 3",
    "resource_type": "WASHING_MACHINE",
    "location": "Pritličje",
    "capacity": 1,
    "is_active": true
}
```

### Update a resource

**PUT** `/api/resources/{id}/`

Manager authentication required.

### Delete a resource

**DELETE** `/api/resources/{id}/`

Manager authentication required.

## 4. Resource availability

Returns available and unavailable hourly time slots for a resource on a selected date.

**GET** `/api/resources/{id}/availability/?date=YYYY-MM-DD`

Example:

`GET /api/resources/1/availability/?date=2026-12-01`

Example response:

```json
{
    "resource": 1,
    "date": "2026-12-01",
    "slots": [
        {
            "start": "2026-12-01T09:00:00+00:00",
            "end": "2026-12-01T10:00:00+00:00",
            "available": true
        },
        {
            "start": "2026-12-01T10:00:00+00:00",
            "end": "2026-12-01T11:00:00+00:00",
            "available": false
        }
    ]
}
```

The endpoint checks:
- Resource activity.
- Existing active reservations.
- Resource capacity.
- Maintenance periods.
- Existing reservation of the same resource by the requesting user.

## 5. Reservations

Reservations represent bookings made by residents.

Authentication is required for all reservation endpoints.

### List reservations

**GET** `/api/reservations/`

- Residents can see their own reservations.
- Managers can see all reservations.

### Create a reservation

**POST** `/api/reservations/`

Request body:

```json
{
    "resource": 1,
    "start": "2026-12-01T10:00:00+01:00"
}
```

The backend automatically:
- Assigns the authenticated user.
- Calculates the end time (one hour after start).
- Sets the initial status to `ACTIVE`.
- Checks whether the reservation is allowed.

### Cancel a reservation

**POST** `/api/reservations/{id}/cancel/`

- Residents can cancel their own reservations.
- Managers can cancel any reservation.

The reservation status changes to `CANCELLED`.

## 6. Permissions

| Operation | Anonymous | Resident | Manager |
|---|---|---|---|
| View resources | Yes | Yes | Yes |
| Create resources | No | No | Yes |
| Update resources | No | No | Yes |
| Delete resources | No | No | Yes |
| View reservations | No | Own only | All |
| Create reservations | No | Yes | No |
| Cancel reservations | No | Own only | All |
| View availability | Yes | Yes | Yes |

## 7. Reservation rules

- Reservations last one hour.
- Reservations must start on a full hour.
- Inactive resources cannot be reserved.
- Resources cannot be reserved during maintenance.
- A resident cannot reserve the same resource twice in the same time slot.
- Reservations cannot exceed the resource capacity.
- Only active reservations count towards capacity.

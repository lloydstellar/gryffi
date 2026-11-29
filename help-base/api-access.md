---
feature_id: api-access
related_features: [api-keys]
---

# API Access

With the API, another system can add participants to Gryffi, invite them to a journey and put them in groups. An HR system can, for example, invite every new employee to the onboarding journey on their first day.

![API on the Organization page: Generate API Key (1)](images/api-access/overview.en.webp)

1. Generate API Key: create the key for the public API. Gryffi shows it once; store it in a safe place.

## What the API can do

- List the published journeys
- Create and delete participants
- Invite a participant to a journey (Gryffi sends the invitation mail)
- List, create and delete groups, and add or remove group members

The API cannot change journeys and does not give analytics.

## Prerequisites

To use the API, you need:

1. **Admin role** in your organization
2. **API Key** generated on the Organization page with **Generate API Key** (1)

[[goto:/dashboard/system-settings#api]]

An organization has one key. **Regenerate Key** makes a new key and the old one stops working at once. **Revoke Key** removes the key.

## Base URL and authentication

The base URL is your Gryffi address followed by `/api/v1`. The **API** tab shows your address as **Base URL**, and its examples use it. In the examples below, replace `https://your-gryffi-address` with that address.

Send the key in the `X-API-Key` header with every request. A key starts with `grf_`. The key gives access to all endpoints below, for your whole organization. You cannot limit a key to some endpoints.

Send request bodies as JSON, with the header `Content-Type: application/json`. Without that header, the answer is 415.

In the URLs and answers of the API, participants are called `end-users` and `end_user`. It is the same thing.

## Endpoints

| Endpoint | Method | What it does |
|----------|--------|--------------|
| `/journeys` | GET | List the published journeys |
| `/end-users` | POST | Create a participant. Returns the existing one if the email address is already known |
| `/end-users` | DELETE | Delete a participant by email address |
| `/invitations` | POST | Invite a participant to a published journey. Creates the participant if needed |
| `/groups` | GET | List the groups with their number of members |
| `/groups` | POST | Create a group |
| `/groups/{id}/members` | GET | List the members of a group |
| `/groups/{id}/members` | POST | Add participants to a group by email address |
| `/groups/{id}/members` | DELETE | Remove participants from a group by email address |
| `/groups/{id}` | DELETE | Delete a group. The group must be empty |

You find the `id` of a journey with **List Journeys** and the `id` of a group with **List Groups**. **Create Group** also returns the `id` of the new group.

## Participants and invitations

### List Journeys

Get the published journeys, to find the `journey_id` for invitations.

```bash
curl -X GET "https://your-gryffi-address/api/v1/journeys" \
  -H "X-API-Key: grf_your_api_key_here"
```

Each journey has `id`, `title`, `description`, `published_at` and `created_at`.

### Create Participant

```bash
curl -X POST "https://your-gryffi-address/api/v1/end-users" \
  -H "X-API-Key: grf_your_api_key_here" \
  -H "Content-Type: application/json" \
  -d '{
    "email": "john.smith@company.com",
    "first_name": "John",
    "last_name": "Smith"
  }'
```

| Field | Required | Notes |
|-------|----------|---|
| `email` | yes | |
| `first_name` | yes | At most 100 characters |
| `last_name` | yes | At most 100 characters |

A new participant gives 201 with `"created": true`. If the email address is already known, the answer is 200 with `"created": false` and the participant as Gryffi has it. The names you sent are then not used. `"active": false` means the participant is deactivated, for example because the account is disabled in Microsoft 365.

### Invite to Journey

Invite a participant to a published journey. Gryffi sends the invitation mail in the language of the journey, or else the language of your organization.

```bash
curl -X POST "https://your-gryffi-address/api/v1/invitations" \
  -H "X-API-Key: grf_your_api_key_here" \
  -H "Content-Type: application/json" \
  -d '{
    "email": "john.smith@company.com",
    "first_name": "John",
    "last_name": "Smith",
    "journey_id": "your-journey-uuid-here",
    "validity_days": 14,
    "max_completions": 1,
    "send_reminder": false
  }'
```

| Field | Required | Notes |
|-------|----------|---|
| `email` | yes | |
| `journey_id` | yes | The `id` from **List Journeys** |
| `first_name`, `last_name` | for a new participant | If the email address is not a participant yet, Gryffi creates one with these names. For a known participant you can leave them out |
| `validity_days` | no | How long the link works: 7, 14 (default), 30 or 90 |
| `max_completions` | no | How often the participant can complete the journey: 1 (default), 2, or -1 for unlimited |
| `send_reminder` | no | `true` sends a reminder halfway through the validity period. Default `false` |

The answer (201) looks like this:

```json
{
  "success": true,
  "message": "Invitation sent successfully",
  "invitation": {
    "id": "8f0c2d1e-5b7a-4c3d-9e2f-1a6b4c8d0e3f",
    "journey_id": "your-journey-uuid-here",
    "journey_title": "Welcome to the team",
    "end_user_email": "john.smith@company.com",
    "end_user_created": true,
    "expires_at": "2026-12-12T09:00:00.000Z",
    "magic_link": "https://your-gryffi-address/e/...",
    "max_completions": 1,
    "send_reminder": false
  }
}
```

`magic_link` is the personal link of the participant, in case you want to send it yourself as well. `end_user_created` says whether Gryffi created a new participant.

The invitation is not made when:

- the participant already has an open invitation for this journey: 409 with `existing_invitation_id`
- the participant is deactivated: 409 with the error `Participant inactive`
- the journey is not published: 400

### Delete Participant

Remove a participant by email address. This also removes their invitations and progress.

```bash
curl -X DELETE "https://your-gryffi-address/api/v1/end-users" \
  -H "X-API-Key: grf_your_api_key_here" \
  -H "Content-Type: application/json" \
  -d '{
    "email": "john.smith@company.com"
  }'
```

## Groups

Groups from the sync with Microsoft 365 or Google Workspace have `"source": "microsoft"` or `"source": "google"`. Their members come from the directory: the next sync replaces the members you add or remove through the API. Change the members of these groups in Microsoft 365 or Google Workspace instead.

### List Groups

Get all groups with their `id`, `name`, `description`, `source` and `member_count`.

```bash
curl -X GET "https://your-gryffi-address/api/v1/groups" \
  -H "X-API-Key: grf_your_api_key_here"
```

### List Group Members

```bash
curl -X GET "https://your-gryffi-address/api/v1/groups/your-group-uuid-here/members" \
  -H "X-API-Key: grf_your_api_key_here"
```

Each member has `id`, `email`, `first_name`, `last_name`, `active` and `added_at`. Deactivated participants stay in the group with `"active": false`.

### Create Group

```bash
curl -X POST "https://your-gryffi-address/api/v1/groups" \
  -H "X-API-Key: grf_your_api_key_here" \
  -H "Content-Type: application/json" \
  -d '{
    "name": "Marketing Team",
    "description": "Optional description"
  }'
```

| Field | Required | Notes |
|-------|----------|---|
| `name` | yes | At most 100 characters. Must be different from the other groups |
| `description` | no | At most 500 characters |

### Add Group Members

Add participants to a group by email address. Send at most 1000 addresses per request. Only existing participants can be added: create new ones first with **Create Participant**.

```bash
curl -X POST "https://your-gryffi-address/api/v1/groups/your-group-uuid-here/members" \
  -H "X-API-Key: grf_your_api_key_here" \
  -H "Content-Type: application/json" \
  -d '{
    "emails": ["john.smith@company.com", "mary.jones@company.com"]
  }'
```

The answer lists each address under `added`, `already_member` or `user_not_found`.

### Remove Group Members

Remove participants from a group by email address. The participants stay in Gryffi.

```bash
curl -X DELETE "https://your-gryffi-address/api/v1/groups/your-group-uuid-here/members" \
  -H "X-API-Key: grf_your_api_key_here" \
  -H "Content-Type: application/json" \
  -d '{
    "emails": ["john.smith@company.com"]
  }'
```

The answer lists each address under `removed`, `not_member` or `user_not_found`.

### Delete Group

Delete a group. Remove all members first.

```bash
curl -X DELETE "https://your-gryffi-address/api/v1/groups/your-group-uuid-here" \
  -H "X-API-Key: grf_your_api_key_here"
```

## Answers and errors

Every answer is JSON. A successful answer has `"success": true`. An error has `"success": false` with `error` and a `message` that says what to change.

| Status | Meaning |
|--------|---------|
| 200, 201 | Done (201: something new was created) |
| 400 | Something in the request is missing or wrong, for example `validity_days` is 45, the body is not valid JSON, or the group you want to delete still has members |
| 401 | No key, or the key is wrong or revoked |
| 403 | The request is not allowed |
| 404 | The journey, group or participant does not exist in your organization |
| 409 | It already exists or cannot be done now: an open invitation, a group with the same name, or an invitation for a deactivated participant |
| 415 | The body is not sent as JSON. Add the header `Content-Type: application/json` |
| 429 | Too many requests. Wait and try again |

## Limits

- 5000 requests per 15 minutes per organization.
- After 30 requests with a wrong key in 15 minutes, an IP address is blocked for the rest of those 15 minutes. Requests with a valid key do not count, also when the answer is 404 or 409.

## Best Practices

- Store the API key in a safe place, such as an environment variable, and never in code.
- Retry after a 429 with a growing wait time.
- Check the answer of every request: a 409 for an invitation means the participant already has one, or is deactivated.

## Related Features

- [[goto:/dashboard/system-settings#api]] - Manage API keys
- See: api-keys

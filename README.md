# Login-Validation-CS361
Repository for CS361

## Purpose
The Login Verification microservice authenticates users by validating credentials with the User Profile Management service and issues secure access tokens.
It also allows other microservices (like Image Storage) to verify tokens to confirm a user’s identity.


## How to Request Data (Programmatically) 
Endpoint: POST /login
Purpose: Authenticate a user and receive an access token.

### Request Parameters:
Parameter	Type	Description
username	string	The user's account name
password	string	The user's password

### Example Request (cURL):
curl -X POST http://localhost:5002/login \
  -H "Content-Type: application/json" \
  -d '{"username":"brennan","password":"mypassword"}'

### Example Request (JavaScript):
const response = await fetch("http://localhost:5002/login", {
  method: "POST",
  headers: { "Content-Type": "application/json" },
  body: JSON.stringify({ username: "brennan", password: "mypassword" })
});
const data = await response.json();


## How to Receive Data (Programmatically)
Data Type: JSON

### Success Response:
{
  "accessToken": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...",
  "expiresAt": "2025-11-04T12:00:00Z"
}

### Failure Response:
{ "error": "invalid_credentials" }
or
{ "error": "account_locked" }


## Token Verification (Used by Other Services)
Endpoint: GET /auth/verify
Headers: Authorization: Bearer <accessToken>

### Example Request (cURL):
curl http://localhost:5002/auth/verify \
  -H "Authorization: Bearer <accessToken>"

### Success Response:
{
  "sub": "user_123",
  "roles": ["user"],
  "exp": 1762345678
}

### Failure Response:
{ "error": "invalid_or_expired_token" }

## UML Sequence Diagram

    sequenceDiagram
        autonumber
        participant U as User / Client
        participant L as Login Verification
        participant P as User Profile
        participant I as Image Storage

    Note over U: User submits login credentials
    U->>L: POST /login { username, password }
    L->>P: GET /users/:username
    P-->>L: { id, passwordHash, roles }
    L->>L: Compare password with hash
    alt valid credentials
        L-->>U: 200 { accessToken, expiresAt }
        Note over U,L: Client stores accessToken for later use
        U->>I: POST /images (Bearer accessToken)
        I->>L: GET /auth/verify (Bearer accessToken)
        L-->>I: 200 { sub, roles, exp }
        I-->>U: 201 { imageId, url }
    else invalid credentials
        L-->>U: 401 { error: "invalid_credentials" }
    end

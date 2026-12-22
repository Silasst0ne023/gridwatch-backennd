# gridwatch-backend
# GRIDWATCH GH – Backend

## Project Description
This repository contains the backend API for GRIDWATCH GH. It handles user authentication, outage reports, community tips and administrative operations.

## Technologies Used
- Node.js
- Express.js
- PostgreSQL
- JSON Web Tokens (JWT)
- bcryptjs

## Requirements
- Node.js and npm
- PostgreSQL
- A code editor such as Visual Studio Code

## How to Run the Application

### 1. Clone the repository
Download or clone this repository to your computer.

### 2. Install dependencies
Open a terminal in the project directory and run:

```bash
npm install
```

### 3. Configure environment variables
Create a `.env` file using `.env.example` as a guide.

Add your PostgreSQL connection details and authentication secret.

### 4. Set up the database
Create a PostgreSQL database and run the SQL commands in `schema.sql`.

### 5. Start the backend server

```bash
npm run dev
```

The API should now be available at the port configured in your environment variables.

## Main Features
- User registration and login
- Password hashing
- User profile management
- Outage report submission and retrieval
- Report confirmations
- Community tips and bookmarks
- Administrative report moderation

## Security
Passwords are hashed before storage. Protected endpoints use JWT authentication.

## Frontend
The frontend is maintained in the separate GRIDWATCH GH Frontend repository.

## Author
GRIDWATCH GH Project


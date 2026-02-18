University Voting and Polling System
Fourth Year Honours Dissertation Project – BSc Computer Science

Overview

This repository contains my fourth-year honours dissertation project: a full-stack university voting and polling system designed to support secure, time-restricted digital voting within an academic environment.

The system was originally deployed on the University of Strathclyde DEVWEB infrastructure as part of the final project submission.

The application demonstrates full-stack development, authentication integration, database design, REST API construction, and frontend state management using Angular.

Key Features

* Secure user authentication using Microsoft OAuth
* Role-based access control (standard users and administrators)
* Poll creation and amendment functionality
* Date and time-controlled poll availability
* Vote submission and automatic result aggregation
* RESTful API architecture
* Persistent data storage with MySQL
* Structured separation of frontend and backend logic

Technology Stack

Frontend:

* Angular (Standalone Component Architecture)
* TypeScript
* HTML5 / CSS3
* Angular Router

Backend:

* Node.js
* Express.js
* REST API design principles

Database:

* MySQL
* Relational schema design
* SQL date and time formatting and validation

Authentication:

* Microsoft OAuth integration (used in production deployment)

System Architecture

The application follows a three-tier architecture:

1. Presentation Layer (Angular Frontend)
   Handles routing, UI rendering, and client-side validation.
   Communicates with the backend via HTTP services.

2. Application Layer (Node.js / Express API)
   Manages business logic.
   Validates poll timing rules.
   Handles authentication and session management.

3. Data Layer (MySQL)
   Stores user accounts.
   Stores poll metadata.
   Stores vote submissions.
   Enforces relational integrity.

Notable Technical Challenges

* Implementing secure OAuth authentication within a university-hosted environment
* Managing poll availability using date and time comparisons
* Handling amendment of existing polls with correct formatting of SQL DATE fields
* Designing a relational schema to prevent duplicate voting
* Separating concerns between frontend state management and backend validation

Project Context

This project was developed as part of my final year dissertation and deployed within a university-hosted environment.

The system was designed to simulate a real-world institutional voting platform with secure login, administrative controls, and structured data storage.

Skills Demonstrated

* Full-stack application development
* REST API design
* Authentication integration
* SQL database schema design
* Frontend state management
* Form validation and date handling
* Debugging cross-layer issues between Angular, Express, and MySQL
* Deployment within hosted server environments

Repository Structure

/frontend   Angular application
/backend    Express API
/database   SQL schema and configuration (if included)

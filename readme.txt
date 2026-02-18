University Voting & Polling System

Fourth Year Honours Project for BSc Computer Science

This repository contains my fourth-year dissertation project: a full-stack university voting and polling system built using Angular, Node.js/Express, and MySQL.

Live Demo Notice
This project was originally deployed on the University of Strathclyde DEVWEB server. The server is no longer active, so the live link is no longer accessible.

The original deployment URL was:
[https://devweb2024.cis.strath.ac.uk/~rgb21167/dist/voting-and-polling/browser/](https://devweb2024.cis.strath.ac.uk/~rgb21167/dist/voting-and-polling/browser/)

As the system was hosted on the university’s internal DEVWEB environment, both the frontend and backend were configured to run automatically on that server. No manual setup was required in the deployed version.

Screenshots of the application in use have been included in this repository to demonstrate functionality and UI design.


Project Overview

The system was designed to allow:

* Secure user authentication (via Microsoft OAuth in production)
* Creation and management of polls
* Vote submission and tracking
* Date/time-controlled poll availability
* Administrative editing and amendment of polls
* Persistent data storage using MySQL

The frontend was developed using Angular (standalone components), and the backend was built using Node.js with Express. Data was stored in a MySQL database and managed using PhpMyAdmin during development.

Technology Stack

Frontend

* Angular (v16+)
* TypeScript
* HTML / CSS

Backend

* Node.js (v18+)
* Express.js

Database

* MySQL (v8+)
* PhpMyAdmin (development management tool)

Authentication

Microsoft OAuth (used in production deployment)


Prerequisite Systems (For Local Setup)

If running locally, ensure the following are installed:

* Node.js (v18.x or later)
  Used to run the Express backend API.

* npm (included with Node.js)
  Used for dependency management.

* Angular CLI (v16 or later)
  Required to build and serve the Angular frontend.
  Install globally:

  npm install -g @angular/cli

* MySQL Server (v8 or later)
  Required to store poll, user, and vote data.

* PhpMyAdmin
  Optional, but useful for managing the MySQL database through a web interface.

* Microsoft Account
  Required for authentication when Microsoft OAuth is enabled.

Deployment Notes

This system was originally configured to run within the University of Strathclyde DEVWEB hosting environment. As this environment is no longer active, the application cannot be accessed via the original hosted URL.

To demonstrate the project:

* Source code is fully available in this repository.
* Screenshots are provided to showcase UI and functionality.
* Database structure and API logic can be reviewed within the backend folder.

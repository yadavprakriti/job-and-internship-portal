CareerConnect – MERN Job Portal

1. Project Overview

CareerConnect is a web-based job portal developed using the MERN stack. It connects job seekers with recruiters through a platform where candidates can search and apply for jobs, while recruiters can post job opportunities and manage applications.

The application provides separate dashboards and functionalities for Candidates, Recruiters, and Administrators.

2. Objectives

* To provide a platform for job seekers and recruiters.
* To simplify job searching and application processes.
* To allow recruiters to create and manage job listings.
* To provide application tracking and status management.
* To provide administrators with job moderation and platform management features.

3. Technologies Used

Frontend

* React.js
* JavaScript
* HTML
* CSS
* Vite

Backend

* Node.js
* Express.js

Database

* MongoDB
* Mongoose

Development Tools

* Visual Studio Code
* Postman
* MongoDB Compass
* Git and GitHub

4. Main Features

Candidate

* Register and log in.
* Browse available job listings.
* Search jobs by role and company.
* Filter jobs by location, category, skills, and job type.
* Apply for available jobs.
* Track submitted applications.

Recruiter

* Register and log in.
* Create job listings.
* Edit existing job listings.
* Delete job listings.
* View received applications.
* View candidate information.
* Update application statuses.

Administrator

* Access the admin dashboard.
* View platform statistics.
* Review job listings.
* Approve or reject job listings.
* Manage platform activities.

5. Project Structure

The project is divided into two main folders:

* client – React frontend.
* server – Node.js and Express backend.

The backend contains routes, models, middleware, and database configuration.

6. Database

The application uses MongoDB to store information.

Main collections:

* Users
* Jobs
* Applications

Mongoose is used to define schemas and interact with MongoDB.

7. Application Workflow

1. Users register and log in.
2. Users access features according to their roles.
3. Recruiters create job listings.
4. Candidates browse and search available jobs.
5. Candidates submit applications.
6. Recruiters review applications and update their statuses.
7. Administrators manage and moderate job listings.

8. Security

* Authentication is used to protect user accounts.
* Role-based authorization controls access to different features.
* Protected backend routes restrict unauthorized actions.

9. Future Enhancements

* Email notifications for application updates.
* Resume upload functionality.
* Advanced job recommendation system.
* Recruiter and candidate profile enhancements.
* Deployment to a cloud hosting platform.

10. Conclusion

CareerConnect provides a centralized platform for job searching, recruitment, and application management. The project demonstrates the practical implementation of frontend development, backend APIs, database management, authentication, and role-based access control using the MERN stack.
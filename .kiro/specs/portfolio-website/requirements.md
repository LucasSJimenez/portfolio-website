# Requirements Document

## Introduction

This document specifies a personal portfolio website that showcases the owner's projects in data science, machine learning, and AI engineering. The website consists of a frontend that visitors browse and a backend that serves project data and accepts contact messages. The frontend, backend, and supporting configuration are stored in a single GitHub repository connected to the owner's GitHub account, with automated checks on every change.

Assumptions made for this draft: the site is a public, read-only experience for visitors; the owner manages projects by editing content files in the repository (no admin login); and the contact form is the only visitor-submitted data. Technology choices are deferred to the design phase.

## Glossary

- **Website**: The complete portfolio system, made up of the Frontend and the Backend.
- **Frontend**: The browser-based user interface that visitors see.
- **Backend**: The server-side application that exposes the Project API and the Contact API.
- **Project_API**: The Backend interface that returns project data to the Frontend.
- **Contact_API**: The Backend interface that receives contact form submissions.
- **Owner**: The person who owns and maintains the Website.
- **Visitor**: Any person who browses the Website.
- **Project**: A portfolio entry with a title, summary, category, tags, date, and optional links, images, and write-up.
- **Project_Category**: One of "Data Science", "Machine Learning", or "AI Engineering".
- **Tag**: A short label attached to a Project, such as a tool, library, or technique name.
- **Project_Content_File**: A structured file in the Repository that defines one Project.
- **Repository**: The GitHub repository that holds all Website source code, content, and configuration.
- **CI_Pipeline**: The automated GitHub workflow that builds and tests the Repository on each change.
- **Contact_Message**: A submission containing a Visitor name, email address, and message body.

## Requirements

### Requirement 1: Source Control in GitHub

**User Story:** As the Owner, I want all frontend and backend code stored in a GitHub repository under my account, so that my work is versioned, backed up, and easy to deploy.

#### Acceptance Criteria

1. THE Repository SHALL be hosted on the Owner's GitHub account.
2. THE Repository SHALL contain the Frontend source, the Backend source, and the Project_Content_Files.
3. THE Repository SHALL contain a README that describes the Website, its folder layout, and the commands to install, run, test, and build it.
4. THE Repository SHALL exclude secrets, credentials, and local environment files through a .gitignore file.
5. THE Repository SHALL contain an example environment file that lists every required environment variable without real values.

### Requirement 2: Home Page

**User Story:** As a Visitor, I want a clear landing page, so that I can quickly understand who the Owner is and what work is shown.

#### Acceptance Criteria

1. WHEN a Visitor opens the root URL, THE Frontend SHALL display the Owner's name, a short professional headline, and a brief introduction.
2. WHEN a Visitor opens the root URL, THE Frontend SHALL display a list of featured Projects.
3. THE Frontend SHALL provide persistent navigation to the Home, Projects, About, and Contact pages.
4. WHEN a Visitor selects a featured Project, THE Frontend SHALL open that Project's detail page.

### Requirement 3: Project Content Management

**User Story:** As the Owner, I want to define each project in a content file, so that I can add or edit projects by committing changes to the repository.

#### Acceptance Criteria

1. THE Backend SHALL load Projects from the Project_Content_Files in the Repository.
2. THE Project_Content_File SHALL define a unique identifier, title, summary, Project_Category, Tags, and date for each Project.
3. WHERE a Project defines them, THE Project_Content_File SHALL support a repository link, a live demo link, images, and a long-form write-up.
4. IF a Project_Content_File is missing a required field or contains an invalid value, THEN THE Backend SHALL report the file name and the invalid field and SHALL exclude that Project from the Project_API.
5. IF two Project_Content_Files define the same identifier, THEN THE Backend SHALL report the duplicate identifier and SHALL exclude the later file from the Project_API.

### Requirement 4: Project API

**User Story:** As a Visitor, I want the site to load project data quickly and reliably, so that I can browse the work without delays or errors.

#### Acceptance Criteria

1. WHEN the Frontend requests the project list, THE Project_API SHALL return all valid Projects sorted by date with the newest first.
2. WHEN the Frontend requests a Project by identifier, THE Project_API SHALL return the full details of that Project.
3. IF the Frontend requests an identifier that does not match any Project, THEN THE Project_API SHALL return a not-found response.
4. WHERE a Project_Category filter is supplied, THE Project_API SHALL return only Projects in that Project_Category.
5. WHERE one or more Tag filters are supplied, THE Project_API SHALL return only Projects that carry every supplied Tag.
6. THE Project_API SHALL return responses in JSON format.

### Requirement 5: Project Browsing

**User Story:** As a Visitor, I want to browse and filter projects by category and tag, so that I can find work relevant to my interest.

#### Acceptance Criteria

1. WHEN a Visitor opens the Projects page, THE Frontend SHALL display each Project with its title, summary, Project_Category, Tags, and thumbnail image when one exists.
2. WHEN a Visitor selects a Project_Category, THE Frontend SHALL display only Projects in that Project_Category.
3. WHEN a Visitor selects one or more Tags, THE Frontend SHALL display only Projects that carry every selected Tag.
4. IF no Projects match the selected filters, THEN THE Frontend SHALL display a message stating that no projects match and SHALL offer a control to clear the filters.
5. IF the Project_API request fails, THEN THE Frontend SHALL display an error message and a retry control.
6. WHILE the Project_API request is in progress, THE Frontend SHALL display a loading indicator.

### Requirement 6: Project Detail Page

**User Story:** As a Visitor, I want a detailed page for each project, so that I can understand the problem, approach, and results.

#### Acceptance Criteria

1. WHEN a Visitor opens a Project detail page, THE Frontend SHALL display the Project's title, date, Project_Category, Tags, and long-form write-up.
2. WHERE a Project has a repository link, THE Frontend SHALL display a link to the repository.
3. WHERE a Project has a live demo link, THE Frontend SHALL display a link to the live demo.
4. WHERE a Project has images, THE Frontend SHALL display the images with alternative text.
5. THE Frontend SHALL render code blocks, headings, lists, and images that appear in a Project write-up written in Markdown.
6. IF a Visitor opens a Project detail URL with an unknown identifier, THEN THE Frontend SHALL display a not-found page with a link to the Projects page.
7. THE Frontend SHALL give each Project detail page a unique URL that a Visitor can share and reload.

### Requirement 7: About Page

**User Story:** As a Visitor, I want to learn about the Owner's background and skills, so that I can judge their expertise.

#### Acceptance Criteria

1. WHEN a Visitor opens the About page, THE Frontend SHALL display the Owner's biography, skills, and professional links.
2. WHERE the Owner provides a resume file, THE Frontend SHALL display a link to download it.
3. THE Frontend SHALL read the About page content from a content file in the Repository.

### Requirement 8: Contact

**User Story:** As a Visitor, I want to send the Owner a message, so that I can ask questions or discuss opportunities.

#### Acceptance Criteria

1. WHEN a Visitor opens the Contact page, THE Frontend SHALL display a form with name, email, and message fields.
2. WHEN a Visitor submits the form, THE Contact_API SHALL validate that the name is non-empty, the email address is well-formed, and the message is non-empty.
3. IF a Contact_Message fails validation, THEN THE Contact_API SHALL reject it with an error that identifies each invalid field, and THE Frontend SHALL display those errors next to the matching fields.
4. WHEN a valid Contact_Message is received, THE Contact_API SHALL deliver it to the Owner and SHALL return a success response.
5. WHEN the Contact_API returns a success response, THE Frontend SHALL display a confirmation message and clear the form.
6. IF delivery of a valid Contact_Message fails, THEN THE Contact_API SHALL return an error response, and THE Frontend SHALL display an error message while keeping the entered values.
7. IF a single client address sends more than 5 Contact_Messages within 10 minutes, THEN THE Contact_API SHALL reject further submissions from that address until the window passes.
8. THE Contact_API SHALL limit the message body to 5000 characters.
9. THE Backend SHALL read mail delivery credentials from environment variables.

### Requirement 9: Responsive and Accessible Design

**User Story:** As a Visitor, I want the site to work well on any device and with assistive technology, so that I can use it comfortably.

#### Acceptance Criteria

1. THE Frontend SHALL render every page without horizontal scrolling at viewport widths from 320 pixels to 1920 pixels.
2. THE Frontend SHALL support keyboard navigation to all interactive elements with a visible focus indicator.
3. THE Frontend SHALL provide alternative text for every non-decorative image.
4. THE Frontend SHALL use text and background color combinations with a contrast ratio of at least 4.5:1.
5. THE Frontend SHALL provide a light and a dark color theme.
6. WHEN a Visitor has not chosen a theme, THE Frontend SHALL use the theme that matches the Visitor's operating system preference.

### Requirement 10: Performance and Search Visibility

**User Story:** As the Owner, I want pages to load fast and appear well in search and link previews, so that more people discover my work.

#### Acceptance Criteria

1. THE Frontend SHALL set a unique page title and meta description on each page.
2. THE Frontend SHALL provide Open Graph title, description, and image metadata for each Project detail page.
3. THE Frontend SHALL provide a sitemap and a robots file.
4. THE Frontend SHALL lazy-load images that are below the initial viewport.
5. THE Frontend SHALL achieve a Lighthouse performance score of at least 90 on the Home page under the default mobile test profile.

### Requirement 11: Continuous Integration

**User Story:** As the Owner, I want automated checks on every change, so that broken code does not reach the live site.

#### Acceptance Criteria

1. WHEN a commit is pushed to the Repository or a pull request is opened, THE CI_Pipeline SHALL install dependencies, run linting, run tests, and build both the Frontend and the Backend.
2. IF any CI_Pipeline step fails, THEN THE CI_Pipeline SHALL mark the change as failed.
3. WHEN a pull request is opened, THE CI_Pipeline SHALL validate every Project_Content_File and fail if any is invalid.

### Requirement 12: Deployment

**User Story:** As the Owner, I want the site published automatically from GitHub, so that merging a change updates the live website.

#### Acceptance Criteria

1. WHEN a change is merged into the main branch and the CI_Pipeline succeeds, THE Repository SHALL trigger a deployment of the Frontend and the Backend.
2. THE Website SHALL be served over HTTPS.
3. THE Repository SHALL document the deployment setup, including required secrets and environment variables, in the README.
4. IF a deployment fails, THEN THE CI_Pipeline SHALL leave the previously deployed version in service and report the failure.
5. WHERE the Owner configures a custom domain, THE Website SHALL be served from that domain.

### Requirement 13: Security

**User Story:** As the Owner, I want the site to resist common web attacks, so that my visitors and my accounts stay safe.

#### Acceptance Criteria

1. THE Backend SHALL restrict cross-origin requests to the Frontend's origin.
2. THE Backend SHALL escape or sanitize Visitor-supplied input before including it in delivered messages.
3. THE Frontend SHALL sanitize rendered Markdown so that scripts in a Project write-up do not execute.
4. THE Backend SHALL send security headers that include Content-Security-Policy, X-Content-Type-Options, and Strict-Transport-Security.
5. IF an unhandled error occurs in the Backend, THEN THE Backend SHALL return a generic error response that omits stack traces and internal details.

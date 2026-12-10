---
inclusion: fileMatch
fileMatchPattern: ".kiro/specs/**/requirements.md"
---

# requirements.md follows req42

Keep writing acceptance criteria in EARS notation ("WHEN ... THE SYSTEM SHALL ..."), and keep the user stories. req42 supplies the structure around them, not a replacement for them: the sections below say what the document covers, EARS says how a single criterion is phrased. Keep req42's canonical section numbers and leave out sections this feature does not touch.

Also relevant:

- *8. Domain Terminology*

  A glossary of technical terms with definitions. The "ubiquitous language" of your domain

  Alphabetically ordered list of term definitions

## 1. Business Goals

**Content:** The business objectives of your product development or project. Short and concise, understandable and transparent for your stakeholders.

**Notations/Tools:** A wide variety of means of expression are available for defining goals, which you can choose according to your mood.

Our recommendation:

- Notation in the form of PAM (Purpose, Advantage, Metric).

Alternative forms of notation:

- Product case
- News from the Future
- Product Canvas
- Value Proposition

There is only one thing you should never do: Work without explicit goals or visions.

Goal definitions according to PAM:

Goal 1:

Advantage 1:

Metric 1:

Goal 2:

Advantage 2:

Metric 2:

Goal 3:

Advantage 3:

Metric 3:

## 2. Stakeholder

**Content:** A (prioritized) list of your stakeholders, along with indications of where these stakeholders can help (or hinder) the analysis work.

**Notations/Tools:**

- Tables or lists (simple form)
- Possibly stakeholder map (more complex form)

Below we have included a simple stakeholder list as an example.

The order "role before person" has been chosen deliberately. This order has proven itself since requirements normally always represent needs from the perspective of a role, but the person taking on the role can change during the project.

If required, you can also add further columns (contact data, ...) - but consider the effort for their maintenance.

| Role | Person | Topic | Influence |
| --- | --- | --- | --- |
| *<Role-1>* | *<Person-1>* | *<Topic-1>* | *<Influence-1>* |
| *<Role-2>* | *<Person-2>* | *<Topic-2>* | *<Influence-2>* |
|  |  |  |  |

## 3. Scope

**Content:** Your product with all external interfaces to (human and automated) neighbors, resp. neighboring systems.

**Notations/Tools:** There are many different means of expression for representing scope delineation, but a good scope delineation makes the interfaces to the context explicit (e.g., in terms of inputs and outputs, of services provided and required, ...).

- Various forms of context diagrams
- Context chart

Insert Context diagram or Context table here.

Optional: add table with explanations of interfaces:

| Interface Name | Meaning/Explanation |
| --- | --- |
| *<IF-1>* | *<Meaning-1>* |
| *<IF-2>* | *<Meaning-2>* |
|  |  |

## 6. Quality Requirements

**Content:** Quality requirements are the "how" to the "what" - qualitative definitions or precisions of the functional requirements.

**Notations/Tools:** Simple textual scenarios, possibly structured according to the sections of Q42, or the ISO 25010 quality tree, or according to VOLERE.

*< quality requirement or scenario 1>* :
*<Link to functional requirements or scope for this quality >*

*< quality requirement or scenario 2>* :
*<Link to functional requirements or scope for this quality >*

*< quality requirement or scenario 3>* :
*<Link to functional requirements or scope for this quality >*

.
 .
 .

*< quality requirement or scenario n>* :
*<Link to functional requirements or scope for this quality >*

## 7. Constraints

**Content:** Technological or organizational (mandated) constraints for the development process, such as mandatory activities, prescribed documents and their content, milestones to be met, ...

**Form:** Simple lists, possibly organized by category.

### 7.1 Organizational Constraints

- *<OrgConstraint1>*

- *<OrgConstraint2>*

- *<OrgContraint3>*

### 7.2 Technical Constraints

- *<TechConstraint1>*

- *<TechConstraint2>*

- *<TechContraint3>*

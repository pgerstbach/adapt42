---
title: '{Product Name}'
created: '{YYYY-MM-DD}'
updated: '{YYYY-MM-DD}'
---

# PRD: {Product Name}

<!-- TEMPLATE GUIDE — act on these notes, then delete them. The body below follows req42, keeping its canonical section numbers. Treat it as expert prior knowledge rather than a checklist: present the sections this product needs, drop one only for a reason a reviewer would agree with, and add a section when the product carries a concern req42 does not name. Capabilities, not implementation. The frontmatter above is how BMAD links this document to the rest — fill it in, never drop a key. -->

<!--
Also consider:

11. Roadmap

"Delivery artifacts put on the timeline" - who delivers what and when?

Whatever you have in use as a planning tool or which allows you to present, if possible on one page, an appropriate overview over a longer period of time.
-->

## 1. Business Goals

<!--
Content: The business objectives of your product development or project. Short and concise, understandable and transparent for your stakeholders.

Notations/Tools: A wide variety of means of expression are available for defining goals, which you can choose according to your mood.

Our recommendation:

- Notation in the form of PAM (Purpose, Advantage, Metric).

Alternative forms of notation:

- Product case
- News from the Future
- Product Canvas
- Value Proposition

There is only one thing you should never do: Work without explicit goals or visions.
-->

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

<!--
Content: A (prioritized) list of your stakeholders, along with indications of where these stakeholders can help (or hinder) the analysis work.

Notations/Tools:

- Tables or lists (simple form)
- Possibly stakeholder map (more complex form)

Below we have included a simple stakeholder list as an example.

The order "role before person" has been chosen deliberately. This order has proven itself since requirements normally always represent needs from the perspective of a role, but the person taking on the role can change during the project.

If required, you can also add further columns (contact data, ...) - but consider the effort for their maintenance.
-->

| Role | Person | Topic | Influence |
| --- | --- | --- | --- |
| *<Role-1>* | *<Person-1>* | *<Topic-1>* | *<Influence-1>* |
| *<Role-2>* | *<Person-2>* | *<Topic-2>* | *<Influence-2>* |
|  |  |  |  |

## 3. Scope

<!--
Content: Your product with all external interfaces to (human and automated) neighbors, resp. neighboring systems.

Notations/Tools: There are many different means of expression for representing scope delineation, but a good scope delineation makes the interfaces to the context explicit (e.g., in terms of inputs and outputs, of services provided and required, ...).

- Various forms of context diagrams
- Context chart
-->

Insert Context diagram or Context table here.

Optional: add table with explanations of interfaces:

| Interface Name | Meaning/Explanation |
| --- | --- |
| *<IF-1>* | *<Meaning-1>* |
| *<IF-2>* | *<Meaning-2>* |
|  |  |

## 4. Product Backlog

<!--
Content: An ordered list of product backlog items (at different levels of granularity: e.g. epics, features and user stories). Backlog items should be prioritized (better term: ranked) among each other.

The items with the greatest added value in terms of implementation effort should be at the top of the backlog to be implemented next.

You have to define explicitly what added value means for you and your development. The simplest definition is the business added value for the customer when implementing the requirement.

Notations/Tools: Proven (regardless of granularity) for epics, features and user stories is the formula:

As <role> I want <functionality> so that <advantage>.

For the more abstract levels (epics, features), compound nouns may also be suitable for describing functionality.

Use ALM tools or ticket systems (JIRA or Azure DevOps) or wikis (like Confluence) to manage your epics, features and stories (linked and ordered).

A two-dimensional representation of the product backlog in the form of a story map has proven particularly useful.
-->

EPIC 1: As *<role>* I want *<functionality>* so that *<advantage>*.
*<optional: Link to models>*.

FEATURE 1.1: As *<role>* I want *<functionality>* so that *<advantage>*.
*<optional: Link to models>*.

STORY 1.1.1: As *<role>* I want *<functionality>* so that *<advantage>*.
*<optional: Link to models>*.

STORY 1.1.x.:As *<role>* I want *<functionality>* so that *<advantage>*.
*<optional: Link to models>*.

EPIC 2: As *<role>* I want *<functionality>* so that *<advantage>*.
*<optional: Link to models>*.

FEATURE 2.1: As *<role>* I want *<functionality>* so that *<advantage>*.
*<optional: Link to models>*.

STORY 2.1.1: As *<role>* I want *<functionality>* so that *<advantage>*.
*<optional: Link to models>*.

STORY 2.1.2: As *<role>* I want *<functionality>* so that *<advantage>*.
*<optional: Link to models>*.

FEATURE 2.2: As *<role>* I want *<functionality>* so that *<advantage>*.
*<optional: Link to models>*.

STORY 2.2.1: As *<role>* I want *<functionality>* so that *<advantage>*.
*<optional: Link to models>*.

STORY 2.2.2: As *<role>* I want *<functionality>* so that *<advantage>*.
*<optional: Link to models>*.

EPIC 3: As *<role>* I want *<functionality>* so that *<advantage>*.
*<optional: Link to models>*.

## 6. Quality Requirements

<!--
Content: Quality requirements are the "how" to the "what" - qualitative definitions or precisions of the functional requirements.

Notations/Tools: Simple textual scenarios, possibly structured according to the sections of Q42, or the ISO 25010 quality tree, or according to VOLERE.
-->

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

<!--
Content: Technological or organizational (mandated) constraints for the development process, such as mandatory activities, prescribed documents and their content, milestones to be met, ...

Form: Simple lists, possibly organized by category.
-->

### 7.1 Organizational Constraints

- *<OrgConstraint1>*

- *<OrgConstraint2>*

- *<OrgContraint3>*

### 7.2 Technical Constraints

- *<TechConstraint1>*

- *<TechConstraint2>*

- *<TechContraint3>*

## 8. Domain Terminology

<!--
Content: A glossary of technical terms with definitions. The "ubiquitous language" of your domain

Notations/Tools: Alphabetically ordered list of term definitions
-->

| Term | Definition |
| --- | --- |
| *<Term-1>* | *<Definition-1>* |
| *<Term-2>* | *<Definition-2>* |
|  |  |

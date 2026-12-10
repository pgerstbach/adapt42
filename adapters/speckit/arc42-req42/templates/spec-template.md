<!-- Added by the arc42-req42 preset (adapt42). -->

## req42 Requirements

<!--
Also consider:

10. Quality Requirements

This section contains all relevant quality requirements.

The most important of these requirements  have already been described in section 1.2. (quality goals), therefore they should only be referenced here.
In this section 10 you should also capture quality requirements with lesser importance, which will not create high risks when they are not fully achieved (but might be *nice-to-have*).

10.1 Quality Requirements Overview

An overview or summary of quality requirements.

Use a simple table in which each line contains a category or topic and a short description of the quality requirement.
Alternatively, you may use a mindmap to structure these quality requirements.
In literature, the idea of a *quality attribute tree* has also been described, which puts the generic term "quality" as the root and uses a tree-like refinement of the term "quality".
[Bass+21] introduced the term "Quality Attribute Utility Tree" for this purpose.

10.2 Quality Scenarios

Quality scenarios make quality requirements concrete and allow to decide whether they are fulfilled (in the sense of acceptance criteria).
Ensure that your scenarios are specific and measurable.

Two kinds of scenarios are especially useful:

- *Usage scenarios* (also called application scenarios or use case scenarios) describe the system’s runtime reaction to a certain stimulus.
This also includes scenarios that describe the system’s efficiency or performance.
Example: The system reacts to a user’s request within one second.
- *Change scenarios* describe the desired effect of a modification or extension of the system or of its immediate environment.
Example: Additional functionality is implemented or requirements for a quality attribute change, and the effort or duration of the change is measured.

Typical information for detailed scenarios include the following:

In short form (favoured in the Q42 model):

- **Context/Background**: What kind of system or component, what is the envirionment or situation?
- **Source/Stimulus**: Who or what initiates or triggers a behaviour, reaction or action.
- **Metric/Acceptance Criteria**: A response including a *measure* or *metric*

The long form of scenarios (favoured by the SEI and [Bass+21]) is more detailed and includes the following information:

- **Scenario ID**: A unique identifier for the scenario.
- **Scenario Name**: A short, descriptive name for the scenario.
- **Source**: The entity (user, system, or event) that initiates the scenario.
- **Stimulus**: The triggering event or condition the system must address.
- **Environment**: The operational context or condition under which the system experiences the stimulus.
- **Artifact**: The building-blocks or other elements of the system affected by the stimulus.
- **Response**: The outcome or behavior the system exhibits in reaction to the stimulus.
- **Response Measure**: The criteria or metric by which the system’s response is evaluated.

See [the Q42 quality model website](https://quality.arc42.org) for detailed examples of quality requirements.
-->

### 1. Business Goals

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

### 2. Stakeholder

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

### 3. Scope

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

### 6. Quality Requirements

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

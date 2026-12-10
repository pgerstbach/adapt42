---
name: '{name}'
type: architecture-spine
purpose: build-substrate    # build-substrate (default) · discussion · report · deck
altitude: feature           # initiative (keeps features) · feature (keeps epics) · epic (keeps stories)
paradigm: '{named design pattern, e.g. hexagonal, layered, pipes-and-filters, actor}'
scope: '{what this spine governs}'
status: draft               # draft · final
created: '{date}'
updated: '{date}'
binds: []                   # capability / unit IDs governed by this spine
sources: []
companions: []
---

# Architecture Spine — {name}

<!-- TEMPLATE GUIDE — act on these notes, then delete them; the finished spine carries no template comment. The body below follows arc42, keeping its canonical section numbers so a reader recognises them. This is a shape, not a script: keep the sections this spine needs and cut the rest, leaving no empty headers. Decisions belong here, rationale belongs in the memlog. Carry structure in diagrams (valid mermaid) and use prose only where it must. The frontmatter above is how BMAD links this document to the rest — fill it in, never drop a key. -->

<!--
Also consider:

2. Architecture Constraints

Any requirement that constraints software architects in their freedom of design and implementation decisions or decision about the development process. These constraints sometimes go beyond individual systems and are valid for whole organizations and companies.

Simple tables of constraints with explanations.
If needed you can subdivide them into
technical constraints, organizational and political constraints and
conventions (e.g. programming or versioning guidelines, documentation or naming conventions)

11. Risks and Technical Debts

A list of identified technical risks or technical debts, ordered by priority

List of risks and/or technical debts, probably including suggested measures to minimize, mitigate or avoid risks or reduce technical debts.
-->

## 3. Context and Scope

<!--
Contents: Context and scope - as the name suggests - delimits your system (i.e. your scope) from all its communication partners
(neighboring systems and users, i.e. the context of your system). It thereby specifies the external interfaces.

If necessary, differentiate the business context (domain specific inputs and outputs) from the technical context (channels, protocols, hardware).

Form: Various options:

- Context diagrams
- Lists of communication partners and their interfaces.
-->

### 3.1 Business Context

<!--
Contents: Specification of **all** communication partners (users, IT-systems, ...) with explanations of domain specific inputs and outputs or interfaces.
Optionally you can add domain specific formats or communication protocols.

Form: All kinds of diagrams that show the system as a black box and specify the domain interfaces to communication partners.

Alternatively (or additionally) you can use a table.
The title of the table is the name of your system, the three columns contain the name of the communication partner, the inputs, and the outputs.
-->

**<Diagram or Table>**

**<optionally: Explanation of external domain interfaces>**

### 3.2 Technical Context

<!--
Contents: Technical interfaces (channels and transmission media) linking your system to its environment. In addition a mapping of domain specific input/output to the channels, i.e. an explanation which I/O uses which channel.

Form: E.g. UML deployment diagram describing channels to neighboring systems,
together with a mapping table showing the relationships between channels and input/output.
-->

**<Diagram or Table>**

**<optionally: Explanation of technical interfaces>**

**<Mapping Input/Output to Channels>**

## 4. Solution Strategy

<!--
Contents: A short summary and explanation of the fundamental decisions and solution strategies, that shape system architecture. It includes

- technology decisions
- decisions about the top-level decomposition of the system, e.g. usage of an architectural pattern or design pattern
- decisions on how to achieve key quality goals
- relevant organizational decisions, e.g. selecting a development process or delegating certain tasks to third parties.

Form: Keep the explanations of such key decisions short.

Motivate what was decided and why it was decided that way,
based upon problem statement, quality goals and key constraints.
Refer to details in the following sections.
-->

## 5. Building Block View

<!--
Content: The building block view shows the static decomposition of the system into building blocks (modules, components, subsystems, classes, interfaces, packages, libraries, frameworks, layers, partitions, tiers, functions, macros, operations, data structures, ...) as well as their dependencies (relationships, associations, ...)

This view is mandatory for every architecture documentation.
In analogy to a house this is the *floor plan*.

Form: The building block view is a hierarchical collection of black boxes and white boxes
(see figure below) and their descriptions.

![Hierarchy of building blocks](https://github.com/arc42/arc42-template/raw/8dff0d9b1f9640684df8c3bbcdc2ee45f989ca0f/EN/images/05_building_blocks-EN.png)

**Level 1** is the white box description of the overall system together with black
box descriptions of all contained building blocks.

**Level 2** zooms into some building blocks of level 1.
Thus it contains the white box description of selected building blocks of level 1, together with black box descriptions of their internal building blocks.

**Level 3** zooms into selected building blocks of level 2, and so on.
-->

### 5.1 Whitebox Overall System

<!--
Here you describe the decomposition of the overall system using the following white box template. It contains

- an overview diagram
 - a motivation for the decomposition
 - black box descriptions of the contained building blocks. For these we offer you alternatives:

- use *one* table for a short and pragmatic overview of all contained building blocks and their interfaces
     - use a list of black box descriptions of the building blocks according to the black box template (see below).
   Depending on your choice of tool this list could be sub-chapters (in text files), sub-pages (in a Wiki) or nested elements (in a modeling tool).

- (optional:) important interfaces, that are not explained in the black box templates of a building block, but are very important for understanding the white box.
Since there are so many ways to specify interfaces why do not provide a specific template for them.
 In the worst case you have to specify and describe syntax, semantics, protocols, error handling,
 restrictions, versions, qualities, necessary compatibilities and many things more.
In the best case you will get away with examples or simple signatures.

Insert your explanations of black boxes from level 1:

If you use tabular form you will only describe your black boxes with name and
responsibility according to the following schema:

| **Name** | **Responsibility** |
| --- | --- |
| *<black box 1>* | *<Text>* |
| *<black box 2>* | *<Text>* |

If you use a list of black box descriptions then you fill in a separate black box template for every important building block .
Its headline is the name of the black box.
-->

***<Overview Diagram>***

**Motivation**

*<text explanation>*

**Contained Building Blocks**
*<Description of contained building block (black boxes)>*

**Important Interfaces**
*<Description of important interfaces>*

#### 5.1.1 <Name black box 1>

<!--
Here you describe <black box 1>
according the the following black box template:

- Purpose/Responsibility
- Interface(s), when they are not extracted as separate paragraphs. This interfaces may include qualities and performance characteristics.
- (Optional) Quality-/Performance characteristics of the black box, e.g.availability, run time behavior, ....
- (Optional) directory/file location
- (Optional) Fulfilled requirements (if you need traceability to requirements).
- (Optional) Open issues/problems/risks
-->

*<Purpose/Responsibility>*

*<Interface(s)>*

*<(Optional) Quality/Performance Characteristics>*

*<(Optional) Directory/File Location>*

*<(Optional) Fulfilled Requirements>*

*<(optional) Open Issues/Problems/Risks>*

#### 5.1.2 <Name black box 2>

*<black box template>*

#### 5.1.3 <Name black box n>

*<black box template>*

#### 5.1.4 <Name interface 1>

...

#### 5.1.5 <Name interface m>

### 5.2 Level 2

<!--
Here you can specify the inner structure of (some) building blocks from level 1 as white boxes.

You have to decide which building blocks of your system are important enough to justify such a detailed description.
Please prefer relevance over completeness. Specify important, surprising, risky, complex or volatile building blocks.
Leave out normal, simple, boring or standardized parts of your system
-->

#### 5.2.1 White Box *<building block 1>*

<!-- ...describes the internal structure of *building block 1*. -->

*<white box template>*

#### 5.2.2 White Box *<building block 2>*

*<white box template>*

...

#### 5.2.3 White Box *<building block m>*

*<white box template>*

### 5.3 Level 3

<!--
Here you can specify the inner structure of (some) building blocks from level 2 as white boxes.

When you need more detailed levels of your architecture please copy this
part of arc42 for additional levels.
-->

#### 5.3.1 White Box <*building block x.1*>

<!-- Specifies the internal structure of *building block x.1*. -->

*<white box template>*

#### 5.3.2 White Box <*building block x.2*>

*<white box template>*

#### 5.3.3 White Box <*building block y.1*>

*<white box template>*

## 6. Runtime View

<!--
Contents: The runtime view describes concrete behavior and interactions of the system’s building blocks in form of scenarios from the following areas:

- important use cases or features: how do building blocks execute them?
- interactions at critical external interfaces: how do building blocks cooperate with users and neighboring systems?
- operation and administration: launch, start-up, stop
- error and exception scenarios

Remark: The main criterion for the choice of possible scenarios (sequences, workflows) is their **architectural relevance**. It is **not** important to describe a large number of scenarios. You should rather document a representative selection.

Form: There are many notations for describing scenarios, e.g.

- numbered list of steps (in natural language)
- activity diagrams or flow charts
- sequence diagrams
- BPMN or EPCs (event process chains)
- state machines
- ...
-->

### 6.1 <Runtime Scenario 1>

- *<insert runtime diagram or textual description of the scenario>*
- _<insert description of the notable aspects of the interactions between the
building block instances depicted in this diagram.>_

### 6.2 <Runtime Scenario 2>

### 6.3 ...

### 6.4 <Runtime Scenario n>

## 7. Deployment View

<!--
Content: The deployment view describes:

1. technical infrastructure used to execute your system, with infrastructure elements like geographical locations, environments, computers, processors, channels and net topologies as well as other infrastructure elements and

2. mapping of (software) building blocks to that infrastructure elements.

Often systems are executed in different environments, e.g. development environment, test environment, production environment. In such cases you should document all relevant environments.

Especially document a deployment view if your software is executed as distributed system with more than one computer, processor, server or container or when you design and construct your own hardware processors and chips.

From a software perspective it is sufficient to capture only those elements of an infrastructure that are needed to show a deployment of your building blocks. Hardware architects can go beyond that and describe an infrastructure to any level of detail they need to capture.

Form: Maybe a highest level deployment diagram is already contained in section 3.2. as
technical context with your own infrastructure as ONE black box. In this section one can
zoom into this black box using additional deployment diagrams:

- UML offers deployment diagrams to express that view. Use it, probably with nested diagrams,
when your infrastructure is more complex.
- When your (hardware) stakeholders prefer other kinds of diagrams rather than a deployment diagram, let them use any kind that is able to show nodes and channels of the infrastructure.
-->

### 7.1 Infrastructure Level 1

<!--
Describe (usually in a combination of diagrams, tables, and text):

- distribution of a system to multiple locations, environments, computers, processors, .., as well as physical connections between them
- important justifications or motivations for this deployment structure
- quality and/or performance features of this infrastructure
- mapping of software artifacts to elements of this infrastructure

For multiple environments or alternative deployments please copy and adapt this section of arc42 for all relevant environments.
-->

***<Overview Diagram>***

**Motivation**

*<explanation in text form>*

**Quality and/or Performance Features**

*<explanation in text form>*

**Mapping of Building Blocks to Infrastructure**
*<description of the mapping>*

### 7.2 Infrastructure Level 2

<!--
Here you can include the internal structure of (some) infrastructure elements from level 1.

Please copy the structure from level 1 for each selected element.
-->

#### 7.2.1 *<Infrastructure Element 1>*

*<diagram + explanation>*

#### 7.2.2 *<Infrastructure Element 2>*

*<diagram + explanation>*

...

#### 7.2.3 *<Infrastructure Element n>*

*<diagram + explanation>*

## 8. Cross-cutting Concepts

<!--
Content: This section describes crosscutting concepts (practices, patterns, regulations or solution ideas).
Such concepts are often related to multiple building blocks.
They may include many different topics, such as the topics shown in the following diagram:

![Possible topics for crosscutting concepts](https://github.com/arc42/arc42-template/raw/8dff0d9b1f9640684df8c3bbcdc2ee45f989ca0f/EN/images/08-concepts-EN.drawio.png)

Form: The form can be varied:

- concept papers with any kind of structure
- example implementations,especially for technical concepts
- cross-cutting model excerpts or scenarios using notations of the architecture views

Structure: Pick **only** the most-needed topics for your system and assign each a level-2 heading in this section (e.g. 8.1, 8.2 etc).

DO NOT ATTEMPT to cover all of the topics of the aforementioned diagram.
-->

### 8.1 *<Concept 1>*

*<explanation>*

### 8.2 *<Concept 2>*

*<explanation>*

...

### 8.3 *<Concept n>*

*<explanation>*

## 9. Architecture Decisions

<!--
Contents: Important, expensive, large scale or risky architecture decisions including rationales.
With "decisions" we mean selecting one alternative based on given criteria.

Please use your judgement to decide whether an architectural decision should be documented
here in this central section or whether you better document it locally
(e.g. within the white box template of one building block).

Avoid redundancy.
Refer to section 4, where you already captured the most important decisions of your architecture.

Form: Various options:

- ADR ([Documenting Architecture Decisions](https://cognitect.com/blog/2011/11/15/documenting-architecture-decisions)) for every important decision
- List or table, ordered by importance and consequences or:
- more detailed in form of separate sections per decision
-->

<!-- One block per decision, with a stable ascending id that is never reused or renumbered. Tag [ADOPTED] when the user or existing reality settled it. These AD blocks are what downstream BMAD work reads, so keep the Binds / Prevents / Rule shape even when the surrounding document follows arc42. -->

### AD-1 — {decision}

- **Binds:** {capability / unit ids, areas, or `all`}
- **Prevents:** {the divergence this stops}
- **Rule:** {the constraint downstream must follow}

## Deferred

<!-- What this spine deliberately does not decide, and what would settle it later. Naming a gap here is a decision; leaving a structural dimension silent is not. -->

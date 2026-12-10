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

## 3. Context and Scope

### 3.1 Business Context

**<Diagram or Table>**

**<optionally: Explanation of external domain interfaces>**

### 3.2 Technical Context

**<Diagram or Table>**

**<optionally: Explanation of technical interfaces>**

**<Mapping Input/Output to Channels>**

## 4. Solution Strategy

## 5. Building Block View

### 5.1 Whitebox Overall System

***<Overview Diagram>***

**Motivation**

*<text explanation>*

**Contained Building Blocks**
*<Description of contained building block (black boxes)>*

**Important Interfaces**
*<Description of important interfaces>*

#### 5.1.1 <Name black box 1>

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

#### 5.2.1 White Box *<building block 1>*

*<white box template>*

#### 5.2.2 White Box *<building block 2>*

*<white box template>*

...

#### 5.2.3 White Box *<building block m>*

*<white box template>*

### 5.3 Level 3

#### 5.3.1 White Box <*building block x.1*>

*<white box template>*

#### 5.3.2 White Box <*building block x.2*>

*<white box template>*

#### 5.3.3 White Box <*building block y.1*>

*<white box template>*

## 6. Runtime View

### 6.1 <Runtime Scenario 1>

- *<insert runtime diagram or textual description of the scenario>*
- _<insert description of the notable aspects of the interactions between the
building block instances depicted in this diagram.>_

### 6.2 <Runtime Scenario 2>

### 6.3 ...

### 6.4 <Runtime Scenario n>

## 7. Deployment View

### 7.1 Infrastructure Level 1

***<Overview Diagram>***

**Motivation**

*<explanation in text form>*

**Quality and/or Performance Features**

*<explanation in text form>*

**Mapping of Building Blocks to Infrastructure**
*<description of the mapping>*

### 7.2 Infrastructure Level 2

#### 7.2.1 *<Infrastructure Element 1>*

*<diagram + explanation>*

#### 7.2.2 *<Infrastructure Element 2>*

*<diagram + explanation>*

...

#### 7.2.3 *<Infrastructure Element n>*

*<diagram + explanation>*

## 8. Cross-cutting Concepts

### 8.1 *<Concept 1>*

*<explanation>*

### 8.2 *<Concept 2>*

*<explanation>*

...

### 8.3 *<Concept n>*

*<explanation>*

## 9. Architecture Decisions

### AD-1 — {decision}

- **Binds:** {capability / unit ids, areas, or `all`}
- **Prevents:** {the divergence this stops}
- **Rule:** {the constraint downstream must follow}

## Deferred
